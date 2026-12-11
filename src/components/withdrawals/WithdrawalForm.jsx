import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSignature,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../lib/api";
import { amountToIndianWords } from "../../utils/numberToWords";

const DENOMINATIONS = [500, 200, 100, 50, 20, 10, 5, 2, 1];

const createInitialDenominations = () =>
  Object.fromEntries(DENOMINATIONS.map((d) => [d, ""]));

const initialForm = {
  accountId: "",
  withdrawalMode: "cash",
  amount: "",
  isThirdParty: false,
  payeeName: "",
  collectorPhone: "",
  collectorIdType: "aadhaar",
  collectorIdNumber: "",
  signatureVerified: false,
  panDeclaration: "pan_on_file",
  panReference: "",
  chequeNumber: "",
  chequeDate: "",
  chequeBearerType: "self",
  transferRail: "dd",
  payoutReference: "",
  beneficiaryBank: "",
  beneficiaryAccount: "",
  beneficiaryIfsc: "",
  remarks: "",
};

const formatBalance = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `wdr-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function WithdrawalForm({ onSuccess, onCancel }) {
  const { user } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [denominations, setDenominations] = useState(createInitialDenominations);
  const [showDenomTally, setShowDenomTally] = useState(false);

  const [accountQuery, setAccountQuery] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [balanceInfo, setBalanceInfo] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [searchingAccounts, setSearchingAccounts] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const response = await api.get("/accounts", {
          params: {
            search: accountQuery.trim() || undefined,
            page: 1,
            limit: 20,
          },
        });
        if (!ignore) {
          const rows = (response.data.data || []).filter(
            (acc) =>
              !["pending", "rejected", "closed", "dormant"].includes(acc.status) &&
              !(acc.status === "frozen" && acc.freezeType !== "credit_freeze")
          );
          setAccounts(rows);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to search accounts"
          );
        }
      } finally {
        if (!ignore) {
          setSearchingAccounts(false);
        }
      }
    }, 220);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [accountQuery]);

  const numericAmount = Number(form.amount) || 0;
  const amountWords = useMemo(
    () => (numericAmount > 0 ? amountToIndianWords(numericAmount) : ""),
    [numericAmount]
  );

  const denominationEntries = useMemo(
    () =>
      DENOMINATIONS.map((denomination) => ({
        denomination,
        count: Math.max(0, Number.parseInt(denominations[denomination], 10) || 0),
      })),
    [denominations]
  );

  const tallyTotal = useMemo(
    () =>
      denominationEntries.reduce(
        (sum, item) => sum + item.denomination * item.count,
        0
      ),
    [denominationEntries]
  );

  const hasDenomInput = denominationEntries.some((item) => item.count > 0);
  const tallyMatches =
    !hasDenomInput || Math.round(tallyTotal * 100) === Math.round(numericAmount * 100);

  const customerInfo = balanceInfo?.customer || selectedAccount?.customer;
  const hasCustomerPan = Boolean(customerInfo?.panMasked);
  const requiresPanCompliance =
    form.withdrawalMode === "cash" && numericAmount >= 50000;
  const needsSignatureCheck =
    form.withdrawalMode === "cash" || form.withdrawalMode === "cheque";

  const withdrawableLimit = balanceInfo?.withdrawableBalance ?? selectedAccount?.balance ?? 0;
  const remainingDailyLimit = balanceInfo?.remainingDailyWithdrawal ?? Infinity;
  const exceedsWithdrawable =
    Boolean(balanceInfo) && numericAmount > withdrawableLimit;
  const exceedsDailyLimit =
    Boolean(balanceInfo) && numericAmount > remainingDailyLimit;
  const isNonHomeCash =
    form.withdrawalMode === "cash" &&
    Boolean(user?.branchCode) &&
    Boolean(balanceInfo?.branch?.branchCode) &&
    user.branchCode !== balanceInfo.branch.branchCode;

  const handleSelectAccount = async (account) => {
    setSelectedAccount(account);
    setBalanceInfo(null);
    setLoadingBalance(true);
    setError("");
    const custPan = account.customer?.panMasked;
    setForm((prev) => ({
      ...prev,
      accountId: account._id,
      signatureVerified: false,
      payeeName: prev.isThirdParty
        ? prev.payeeName
        : account.customer?.fullName || "",
      panDeclaration: custPan ? "pan_on_file" : "pan_provided",
    }));

    try {
      const { data } = await api.get(`/accounts/${account._id}/balance`);
      setBalanceInfo(data.data || null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to verify withdrawable balance"
      );
    } finally {
      setLoadingBalance(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "isThirdParty") {
      setForm((prev) => ({
        ...prev,
        isThirdParty: checked,
        payeeName: checked ? "" : customerInfo?.fullName || "",
        chequeBearerType: checked ? "bearer" : "self",
      }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleDenominationChange = (denom, value) => {
    const clean =
      value === "" ? "" : String(Math.max(0, Number.parseInt(value, 10) || 0));
    setDenominations((prev) => ({ ...prev, [denom]: clean }));
  };

  const handleSyncTallyToAmount = () => {
    if (tallyTotal > 0) {
      setForm((prev) => ({ ...prev, amount: tallyTotal.toFixed(2) }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.accountId) {
      setError("Please select a source account.");
      return;
    }

    if (needsSignatureCheck && !form.signatureVerified) {
      setError(
        "Please verify the account holder's photo & specimen signature before submitting counter payout."
      );
      return;
    }

    if (form.withdrawalMode === "cash" && hasDenomInput && !tallyMatches) {
      setError(
        `Cash denomination tally (${formatBalance(tallyTotal)}) does not match payout Amount (${formatBalance(numericAmount)}).`
      );
      return;
    }

    const payload = {
      accountId: form.accountId,
      withdrawalMode: form.withdrawalMode,
      amount: form.amount,
      isThirdParty: form.isThirdParty,
      payeeName: form.payeeName.trim(),
      signatureVerified: form.signatureVerified,
      remarks: form.remarks.trim(),
    };

    if (form.isThirdParty) {
      payload.collectorPhone = form.collectorPhone.trim();
      payload.collectorIdType = form.collectorIdType;
      payload.collectorIdNumber = form.collectorIdNumber.trim();
    }

    if (form.withdrawalMode === "cash") {
      if (hasDenomInput) {
        payload.cashDenominations = denominationEntries.filter(
          (d) => d.count > 0
        );
      }
      if (requiresPanCompliance) {
        payload.panDeclaration = form.panDeclaration;
        if (form.panDeclaration === "pan_provided") {
          payload.panReference = form.panReference.trim().toUpperCase();
        }
      }
    }

    if (form.withdrawalMode === "cheque") {
      payload.chequeNumber = form.chequeNumber.trim();
      payload.chequeBearerType = form.chequeBearerType;
      if (form.chequeDate) {
        payload.chequeDate = form.chequeDate;
      }
    }

    if (form.withdrawalMode === "transfer") {
      payload.transferRail = form.transferRail;
      payload.payoutReference = form.payoutReference.trim();
      payload.beneficiaryBank = form.beneficiaryBank.trim();
      payload.beneficiaryAccount = form.beneficiaryAccount.trim();
      payload.beneficiaryIfsc = form.beneficiaryIfsc.trim().toUpperCase();
    }

    try {
      setSubmitting(true);

      const response = await api.post("/withdrawals", payload, {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      });

      setForm(initialForm);
      setDenominations(createInitialDenominations());
      setSelectedAccount(null);
      setBalanceInfo(null);
      setIdempotencyKey(createIdempotencyKey());
      onSuccess?.(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create withdrawal request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 max-h-[75vh] overflow-y-auto pr-1"
    >
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Searchable Source Account Selector */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Source Account (Search by Account #, Name, or CIF)
        </label>

        {selectedAccount ? (
          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Wallet size={15} className="text-blue-900" />
                  <span className="font-mono text-sm font-bold text-gray-900">
                    {selectedAccount.accountNumber}
                  </span>
                  <span className="rounded-full bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-medium text-blue-900 capitalize">
                    {balanceInfo?.savingsProduct?.productName ||
                      selectedAccount.savingsProduct?.productName ||
                      selectedAccount.accountType}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 capitalize">
                    {selectedAccount.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-700">
                  Holder:{" "}
                  <span className="font-semibold">
                    {customerInfo?.fullName || "Unlinked Customer"}
                  </span>{" "}
                  ({customerInfo?.customerCode || "—"}) • Branch:{" "}
                  <span className="font-mono">
                    {balanceInfo?.branch?.branchCode ||
                      selectedAccount.branch?.branchCode ||
                      "—"}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedAccount(null);
                  setBalanceInfo(null);
                  setForm((prev) => ({
                    ...prev,
                    accountId: "",
                    signatureVerified: false,
                  }));
                }}
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
              >
                Change
              </button>
            </div>

            {loadingBalance ? (
              <p className="text-xs text-gray-500">
                Fetching withdrawable balance & daily limits...
              </p>
            ) : (
              balanceInfo && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg bg-white border border-blue-100 p-2.5 text-xs">
                  <div>
                    <p className="text-[11px] text-gray-500">Ledger Balance</p>
                    <p className="font-semibold text-gray-900 tabular-nums">
                      {formatBalance(balanceInfo.balance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-500">Holds / Min Bal</p>
                    <p className="font-medium text-amber-800 tabular-nums">
                      {formatBalance(
                        (balanceInfo.pendingHold || 0) +
                          (balanceInfo.unclearedCheque || 0) +
                          (balanceInfo.lienAmount || 0) +
                          (balanceInfo.minimumBalance || 0)
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-500">Withdrawable</p>
                    <p className="font-bold text-emerald-700 tabular-nums">
                      {formatBalance(balanceInfo.withdrawableBalance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-500">Daily Limit Left</p>
                    <p className="font-semibold text-blue-900 tabular-nums">
                      {formatBalance(balanceInfo.remainingDailyWithdrawal)}
                    </p>
                  </div>
                </div>
              )
            )}

            {isNonHomeCash && (
              <div className="flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs text-amber-900">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Non-Home Branch Cash Payout ({user.branchCode} vs {balanceInfo.branch.branchCode}): verify ID carefully.
                </span>
              </div>
            )}

            {exceedsWithdrawable && (
              <div className="flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs text-red-800">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Requested amount exceeds Net Withdrawable Balance ({formatBalance(withdrawableLimit)}).
                </span>
              </div>
            )}

            {!exceedsWithdrawable && exceedsDailyLimit && (
              <div className="flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs text-red-800">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Requested amount exceeds remaining daily withdrawal limit ({formatBalance(remainingDailyLimit)}).
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                value={accountQuery}
                onChange={(e) => {
                  setSearchingAccounts(true);
                  setAccountQuery(e.target.value);
                }}
                placeholder="Type account number (KNB...), customer name, or CIF..."
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="max-h-40 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100 bg-white">
              {searchingAccounts ? (
                <p className="p-3 text-xs text-gray-500">Searching accounts...</p>
              ) : accounts.length === 0 ? (
                <p className="p-3 text-xs text-gray-500">
                  No debit-eligible accounts matched your query.
                </p>
              ) : (
                accounts.map((account) => (
                  <button
                    key={account._id}
                    type="button"
                    onClick={() => handleSelectAccount(account)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-blue-50"
                  >
                    <div>
                      <span className="font-mono font-semibold text-gray-900">
                        {account.accountNumber}
                      </span>{" "}
                      <span className="text-gray-700">
                        — {account.customer?.fullName || "Unlinked Customer"}
                      </span>
                      <div className="text-[11px] text-gray-500">
                        {account.accountType} • Branch {account.branch?.branchCode || "—"} •{" "}
                        <span className="capitalize">{account.status}</span>
                      </div>
                    </div>
                    <span className="font-semibold text-gray-900 tabular-nums">
                      {formatBalance(account.balance ?? 0)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mode & Amount */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Withdrawal Mode
          </label>
          <select
            name="withdrawalMode"
            value={form.withdrawalMode}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          >
            <option value="cash">Cash Withdrawal (GL 1001)</option>
            <option value="cheque">Cheque Withdrawal (GL 1002)</option>
            <option value="transfer">DD / Banker&apos;s Cheque / Bank Payout</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Amount (INR)
          </label>
          <input
            type="number"
            name="amount"
            value={form.amount}
            onChange={handleChange}
            min="0.01"
            step="0.01"
            required
            placeholder="0.00"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm font-semibold tabular-nums"
          />
          {amountWords && (
            <p className="mt-1 text-[11px] text-blue-800 font-medium">
              {amountWords}
            </p>
          )}
        </div>
      </div>

      {/* Teller Specimen Signature & Photo Check */}
      {selectedAccount && needsSignatureCheck && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
              <FileSignature size={15} className="text-indigo-700" />
              <span>Customer Photo & Specimen Signature Verification</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span
                className={`rounded px-2 py-0.5 font-medium ${
                  balanceInfo?.customer?.hasPhotoOnFile
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Photo: {balanceInfo?.customer?.hasPhotoOnFile ? "On File" : "Not Uploaded"}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-medium ${
                  balanceInfo?.customer?.hasSignatureOnFile
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Signature: {balanceInfo?.customer?.hasSignatureOnFile ? "On File" : "Not Uploaded"}
              </span>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              name="signatureVerified"
              checked={form.signatureVerified}
              onChange={handleChange}
              className="rounded border-gray-300"
            />
            <span>
              I confirm customer Photo & Specimen Signature match the withdrawal voucher / cheque.
            </span>
          </label>
        </div>
      )}

      {/* Cash Payout Denomination Sheet */}
      {form.withdrawalMode === "cash" && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowDenomTally((prev) => !prev)}
              className="text-xs font-semibold text-blue-800 hover:underline"
            >
              {showDenomTally
                ? "Hide Cash Denomination Dispense Sheet"
                : "+ Add Cash Denomination Dispense Tally"}
            </button>

            {hasDenomInput && (
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    tallyMatches ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  Tally: {formatBalance(tallyTotal)}{" "}
                  {tallyMatches
                    ? "✓"
                    : `(Diff: ${formatBalance(numericAmount - tallyTotal)})`}
                </span>
                {!tallyMatches && tallyTotal > 0 && (
                  <button
                    type="button"
                    onClick={handleSyncTallyToAmount}
                    className="rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-50"
                  >
                    Set Amount
                  </button>
                )}
              </div>
            )}
          </div>

          {showDenomTally && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {DENOMINATIONS.map((denom) => (
                <div
                  key={denom}
                  className="rounded border border-gray-200 bg-white p-1.5"
                >
                  <label className="block text-[11px] font-semibold text-gray-600">
                    ₹{denom} ×
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={denominations[denom]}
                    onChange={(e) =>
                      handleDenominationChange(denom, e.target.value)
                    }
                    placeholder="0"
                    className="mt-0.5 w-full text-xs font-mono outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* High-Value Cash Payout Compliance (>= 50,000) */}
      {requiresPanCompliance && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <ShieldCheck size={15} />
            <span>High-Value Cash Payout Check (Withdrawal ≥ ₹50,000)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-amber-900 mb-1">
                PAN Verification Method
              </label>
              <select
                name="panDeclaration"
                value={form.panDeclaration}
                onChange={handleChange}
                className="w-full rounded-lg border border-amber-300 bg-white p-2 text-xs"
              >
                {hasCustomerPan && (
                  <option value="pan_on_file">
                    Use Customer Verified PAN ({customerInfo.panMasked})
                  </option>
                )}
                <option value="pan_provided">Verify PAN on Counter Voucher</option>
                <option value="form_60">Form 60 / Exemption Recorded</option>
              </select>
            </div>

            {form.panDeclaration === "pan_provided" && (
              <div>
                <label className="block font-medium text-amber-900 mb-1">
                  PAN Number (10 chars)
                </label>
                <input
                  type="text"
                  name="panReference"
                  value={form.panReference}
                  onChange={handleChange}
                  maxLength={10}
                  required
                  placeholder="ABCDE1234F"
                  className="w-full rounded-lg border border-amber-300 bg-white p-2 text-xs font-mono uppercase"
                />
              </div>
            )}

            {form.panDeclaration === "pan_on_file" && hasCustomerPan && (
              <div className="flex items-center gap-1.5 text-emerald-800 font-medium pt-4">
                <CheckCircle2 size={15} />
                <span>PAN {customerInfo.panMasked} verified on CIF</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Self vs Third-Party / Bearer Payee */}
      <div className="rounded-lg border border-gray-200 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-gray-700">
            Payee / Collector Details
          </span>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              name="isThirdParty"
              checked={form.isThirdParty}
              onChange={handleChange}
              className="rounded border-gray-300"
            />
            <span>Bearer / Third-Party Collector</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Payee / Collector Name {form.isThirdParty ? "*" : ""}
            </label>
            <input
              type="text"
              name="payeeName"
              value={form.payeeName}
              onChange={handleChange}
              required={form.isThirdParty}
              maxLength={120}
              placeholder="Full name of collector"
              className="w-full rounded-lg border border-gray-300 p-2 text-sm"
            />
          </div>

          {form.isThirdParty && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Collector Mobile *
                </label>
                <input
                  type="text"
                  name="collectorPhone"
                  value={form.collectorPhone}
                  onChange={handleChange}
                  required={needsSignatureCheck}
                  maxLength={15}
                  placeholder="10-digit mobile"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Collector ID Proof Type
                </label>
                <select
                  name="collectorIdType"
                  value={form.collectorIdType}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                >
                  <option value="aadhaar">Aadhaar (Last 4 / Masked)</option>
                  <option value="pan">PAN Card</option>
                  <option value="driving_license">Driving License</option>
                  <option value="voter_id">Voter ID</option>
                  <option value="passport">Passport</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  ID Proof Reference
                </label>
                <input
                  type="text"
                  name="collectorIdNumber"
                  value={form.collectorIdNumber}
                  onChange={handleChange}
                  maxLength={30}
                  placeholder="Masked ID / Ref #"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Cheque Withdrawal Fields */}
      {form.withdrawalMode === "cheque" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-gray-50 p-3 border border-gray-200">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Cheque Number *
            </label>
            <input
              type="text"
              name="chequeNumber"
              value={form.chequeNumber}
              onChange={handleChange}
              required
              maxLength={30}
              placeholder="e.g. 500123"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Cheque Date
            </label>
            <input
              type="date"
              name="chequeDate"
              value={form.chequeDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Cheque Payee Type
            </label>
            <select
              name="chequeBearerType"
              value={form.chequeBearerType}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            >
              <option value="self">Self</option>
              <option value="bearer">Bearer</option>
              <option value="order">Order</option>
            </select>
          </div>
        </div>
      )}

      {/* DD / Banker's Cheque / Bank Transfer Payout Fields */}
      {form.withdrawalMode === "transfer" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 border border-gray-200">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Payout Instrument / Rail
            </label>
            <select
              name="transferRail"
              value={form.transferRail}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            >
              <option value="dd">Demand Draft / Banker&apos;s Cheque</option>
              <option value="neft">NEFT Payout</option>
              <option value="rtgs">RTGS Payout</option>
              <option value="imps">IMPS Payout</option>
              <option value="internal">Internal Book Adjustment</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              DD / UTR / Instrument Ref
            </label>
            <input
              type="text"
              name="payoutReference"
              value={form.payoutReference}
              onChange={handleChange}
              maxLength={64}
              placeholder="DD / UTR reference #"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Beneficiary Bank
            </label>
            <input
              type="text"
              name="beneficiaryBank"
              value={form.beneficiaryBank}
              onChange={handleChange}
              maxLength={120}
              placeholder="Destination bank name"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Beneficiary Account / IFSC
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                name="beneficiaryAccount"
                value={form.beneficiaryAccount}
                onChange={handleChange}
                maxLength={40}
                placeholder="Account #"
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs font-mono"
              />
              <input
                type="text"
                name="beneficiaryIfsc"
                value={form.beneficiaryIfsc}
                onChange={handleChange}
                maxLength={11}
                placeholder="IFSC"
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs font-mono uppercase"
              />
            </div>
          </div>
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">
          Remarks
        </label>
        <textarea
          name="remarks"
          value={form.remarks}
          onChange={handleChange}
          maxLength={250}
          rows={2}
          placeholder="Withdrawal purpose or slip remarks"
          className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={
            submitting ||
            !form.accountId ||
            exceedsWithdrawable ||
            exceedsDailyLimit
          }
          className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Withdrawal"}
        </button>
      </div>
    </form>
  );
}
