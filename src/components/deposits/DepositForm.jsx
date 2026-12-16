import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Search, ShieldCheck, Wallet } from "lucide-react";
import api from "../../lib/api";
import { amountToIndianWords } from "../../utils/numberToWords";
import { formatINR as formatBalance } from "../../utils/formatters";

const DENOMINATIONS = [500, 200, 100, 50, 20, 10, 5, 2, 1];

const createInitialDenominations = () =>
  Object.fromEntries(DENOMINATIONS.map((d) => [d, ""]));

const initialForm = {
  accountId: "",
  paymentMode: "cash",
  amount: "",
  isThirdParty: false,
  depositorName: "",
  depositorPhone: "",
  depositorIdType: "aadhaar",
  depositorIdNumber: "",
  panDeclaration: "pan_on_file",
  panReference: "",
  chequeNumber: "",
  chequeDate: "",
  bankName: "",
  chequeIfsc: "",
  drawerName: "",
  transferRail: "neft",
  utrReference: "",
  remitterName: "",
  remitterBank: "",
  remarks: "",
};

const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `dep-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function DepositForm({ onSuccess, onCancel }) {
  const [form, setForm] = useState(initialForm);
  const [denominations, setDenominations] = useState(createInitialDenominations);
  const [showDenomTally, setShowDenomTally] = useState(false);

  const [accountQuery, setAccountQuery] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [accountsTotal, setAccountsTotal] = useState(0);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [searchingAccounts, setSearchingAccounts] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  useEffect(() => {
    const trimmed = accountQuery.trim();
    if (trimmed.length < 2) {
      return undefined;
    }

    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const response = await api.get("/accounts", {
          params: {
            search: trimmed,
            page: 1,
            limit: 20,
          },
        });
        if (!ignore) {
          const rows = (response.data.data || []).filter(
            (acc) =>
              ["savings", "current"].includes(acc.accountType) &&
              !["pending", "rejected", "closed"].includes(acc.status) &&
              !(acc.status === "frozen" && acc.freezeType !== "debit_freeze")
          );
          setAccounts(rows);
          setAccountsTotal(response.data?.pagination?.total ?? rows.length);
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

  const customerOnAccount = selectedAccount?.customer;
  const hasCustomerPan = Boolean(customerOnAccount?.panMasked);
  const requiresPanCompliance = form.paymentMode === "cash" && numericAmount >= 50000;
  const isBsbdaCapRisk =
    selectedAccount?.savingsProduct?.schemeCategory === "zero_balance" &&
    numericAmount > 0 &&
    (selectedAccount.balance || 0) + numericAmount > 100000;

  const handleSelectAccount = (account) => {
    setSelectedAccount(account);
    const custPan = account.customer?.panMasked;
    setForm((prev) => ({
      ...prev,
      accountId: account._id,
      depositorName: prev.isThirdParty
        ? prev.depositorName
        : account.customer?.fullName || "",
      panDeclaration: custPan ? "pan_on_file" : "pan_provided",
    }));
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "isThirdParty") {
      setForm((prev) => ({
        ...prev,
        isThirdParty: checked,
        depositorName: checked
          ? ""
          : selectedAccount?.customer?.fullName || "",
      }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleDenominationChange = (denom, value) => {
    const clean = value === "" ? "" : String(Math.max(0, Number.parseInt(value, 10) || 0));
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
      setError("Please select a receiving account.");
      return;
    }

    if (form.paymentMode === "cash" && hasDenomInput && !tallyMatches) {
      setError(
        `Cash denomination tally (${formatBalance(tallyTotal)}) does not match Amount (${formatBalance(numericAmount)}).`
      );
      return;
    }

    const payload = {
      accountId: form.accountId,
      paymentMode: form.paymentMode,
      amount: form.amount,
      isThirdParty: form.isThirdParty,
      depositorName: form.depositorName.trim(),
      remarks: form.remarks.trim(),
    };

    if (form.isThirdParty) {
      payload.depositorPhone = form.depositorPhone.trim();
      payload.depositorIdType = form.depositorIdType;
      payload.depositorIdNumber = form.depositorIdNumber.trim();
    }

    if (form.paymentMode === "cash") {
      if (hasDenomInput) {
        payload.cashDenominations = denominationEntries.filter((d) => d.count > 0);
      }
      if (requiresPanCompliance) {
        payload.panDeclaration = form.panDeclaration;
        if (form.panDeclaration === "pan_provided") {
          payload.panReference = form.panReference.trim().toUpperCase();
        }
      }
    }

    if (form.paymentMode === "cheque") {
      payload.chequeNumber = form.chequeNumber.trim();
      payload.bankName = form.bankName.trim();
      payload.chequeIfsc = form.chequeIfsc.trim().toUpperCase();
      payload.drawerName = form.drawerName.trim();
      if (form.chequeDate) {
        payload.chequeDate = form.chequeDate;
      }
    }

    if (form.paymentMode === "transfer") {
      payload.transferRail = form.transferRail;
      payload.utrReference = form.utrReference.trim();
      payload.remitterName = form.remitterName.trim();
      payload.remitterBank = form.remitterBank.trim();
    }

    try {
      setSubmitting(true);

      const response = await api.post("/deposits", payload, {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      });

      setForm(initialForm);
      setDenominations(createInitialDenominations());
      setSelectedAccount(null);
      setIdempotencyKey(createIdempotencyKey());
      onSuccess?.(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create deposit request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Searchable Receiving Account Selector */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Receiving Account (Search by Account #, Name, or CIF)
        </label>

        {selectedAccount ? (
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Wallet size={15} className="text-blue-900" />
                  <span className="font-mono text-sm font-bold text-gray-900">
                    {selectedAccount.accountNumber}
                  </span>
                  <span className="rounded-full bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-medium text-blue-900 capitalize">
                    {selectedAccount.savingsProduct?.productName || selectedAccount.accountType}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                      selectedAccount.status === "active"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {selectedAccount.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-700">
                  Holder:{" "}
                  <span className="font-semibold">
                    {customerOnAccount?.fullName || "Unlinked Customer"}
                  </span>{" "}
                  ({customerOnAccount?.customerCode || "—"}) • Branch:{" "}
                  <span className="font-mono">
                    {selectedAccount.branch?.branchCode || "—"}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-gray-600">
                  Balance: <span className="font-semibold">{formatBalance(selectedAccount.balance ?? 0)}</span> •
                  KYC: <span className="capitalize font-medium">{customerOnAccount?.kycStatus || "—"}</span> •
                  PAN:{" "}
                  <span className="font-mono font-medium">
                    {customerOnAccount?.panMasked || "Not on file"}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedAccount(null);
                  setForm((prev) => ({ ...prev, accountId: "" }));
                }}
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
              >
                Change
              </button>
            </div>

            {selectedAccount.status === "dormant" && (
              <div className="rounded-lg bg-amber-100/80 px-2.5 py-1.5 text-xs text-amber-900">
                Note: Account is <strong>Dormant</strong>. Credit deposits are allowed; KYC reactivation is required before any debit.
              </div>
            )}

            {isBsbdaCapRisk && (
              <div className="flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs text-amber-900">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  BSBDA Alert: Post-deposit balance ({formatBalance((selectedAccount.balance || 0) + numericAmount)}) exceeds ₹1,00,000 basic savings cap.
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
                  const val = e.target.value;
                  setAccountQuery(val);
                  if (val.trim().length >= 2) {
                    setSearchingAccounts(true);
                  } else {
                    setSearchingAccounts(false);
                    setAccounts([]);
                    setAccountsTotal(0);
                  }
                }}
                placeholder="Type account number (KNB...), customer name, or CIF..."
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            {accountQuery.trim().length < 2 ? (
              <p className="text-[11px] text-slate-500">
                Enter at least 2 characters (account number, customer name, or CIF) to search operative Savings/Current accounts.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100 bg-white">
                {searchingAccounts ? (
                  <p className="p-3 text-xs text-gray-500">Searching accounts...</p>
                ) : accounts.length === 0 ? (
                  <p className="p-3 text-xs text-gray-500">
                    No credit-eligible operative accounts matched &ldquo;{accountQuery.trim()}&rdquo;.
                  </p>
                ) : (
                  <>
                    {accounts.map((account) => (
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
                          <div className="text-[11px] text-gray-500 capitalize">
                            {account.accountType} • Branch {account.branch?.branchCode || "—"} •{" "}
                            {account.status}
                          </div>
                        </div>
                        <span className="font-semibold text-gray-900 tabular-nums">
                          {formatBalance(account.balance ?? 0)}
                        </span>
                      </button>
                    ))}
                    {accountsTotal > accounts.length && (
                      <p className="bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
                        Showing top {accounts.length} of {accountsTotal} matching accounts — type more to refine.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode & Amount */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Deposit Instrument / Mode
          </label>
          <select
            name="paymentMode"
            value={form.paymentMode}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          >
            <option value="cash">Cash Deposit (GL 1001)</option>
            <option value="cheque">Cheque / CTS Clearing (GL 1004)</option>
            <option value="transfer">Inward Bank Transfer / DD (GL 1002)</option>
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

      {/* Cash Denomination Sheet */}
      {form.paymentMode === "cash" && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowDenomTally((prev) => !prev)}
              className="text-xs font-semibold text-blue-800 hover:underline"
            >
              {showDenomTally ? "Hide Cash Denomination Sheet" : "+ Add Cash Denomination Tally"}
            </button>

            {hasDenomInput && (
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    tallyMatches ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  Tally: {formatBalance(tallyTotal)} {tallyMatches ? "✓" : `(Diff: ${formatBalance(numericAmount - tallyTotal)})`}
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
                <div key={denom} className="rounded border border-gray-200 bg-white p-1.5">
                  <label className="block text-[11px] font-semibold text-gray-600">
                    ₹{denom} ×
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={denominations[denom]}
                    onChange={(e) => handleDenominationChange(denom, e.target.value)}
                    placeholder="0"
                    className="mt-0.5 w-full text-xs font-mono outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Income Tax Rule 114B (>= 50,000 Cash PAN / Form 60) */}
      {requiresPanCompliance && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <ShieldCheck size={15} />
            <span>Income Tax Rule 114B Compliance (Cash Deposit ≥ ₹50,000)</span>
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
                    Use Customer Verified PAN ({customerOnAccount.panMasked})
                  </option>
                )}
                <option value="pan_provided">Enter PAN on Deposit Slip</option>
                <option value="form_60">Form 60 Declaration Collected</option>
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
                <span>PAN {customerOnAccount.panMasked} verified on CIF</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Self vs Third-Party Depositor */}
      <div className="rounded-lg border border-gray-200 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-gray-700">Depositor Details</span>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              name="isThirdParty"
              checked={form.isThirdParty}
              onChange={handleChange}
              className="rounded border-gray-300"
            />
            <span>Third-Party Depositor (Not Account Holder)</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Depositor Name {form.isThirdParty ? "*" : ""}
            </label>
            <input
              type="text"
              name="depositorName"
              value={form.depositorName}
              onChange={handleChange}
              required={form.isThirdParty}
              maxLength={120}
              placeholder="Name on deposit slip"
              className="w-full rounded-lg border border-gray-300 p-2 text-sm"
            />
          </div>

          {form.isThirdParty && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Depositor Mobile *
                </label>
                <input
                  type="text"
                  name="depositorPhone"
                  value={form.depositorPhone}
                  onChange={handleChange}
                  required={form.paymentMode === "cash"}
                  maxLength={15}
                  placeholder="10-digit mobile"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  ID Proof Type
                </label>
                <select
                  name="depositorIdType"
                  value={form.depositorIdType}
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
                  name="depositorIdNumber"
                  value={form.depositorIdNumber}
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

      {/* Cheque Fields */}
      {form.paymentMode === "cheque" && (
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
              placeholder="e.g. 100234"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Issuing Bank *
            </label>
            <input
              type="text"
              name="bankName"
              value={form.bankName}
              onChange={handleChange}
              required
              maxLength={120}
              placeholder="e.g. State Bank of India"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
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
              Drawer Name
            </label>
            <input
              type="text"
              name="drawerName"
              value={form.drawerName}
              onChange={handleChange}
              maxLength={120}
              placeholder="Name printed on cheque"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Drawee Bank IFSC
            </label>
            <input
              type="text"
              name="chequeIfsc"
              value={form.chequeIfsc}
              onChange={handleChange}
              maxLength={11}
              placeholder="SBIN0000123"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono uppercase"
            />
          </div>
        </div>
      )}

      {/* Inward Transfer / DD Fields */}
      {form.paymentMode === "transfer" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 border border-gray-200">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Inward Rail / Instrument
            </label>
            <select
              name="transferRail"
              value={form.transferRail}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            >
              <option value="neft">Inward NEFT</option>
              <option value="rtgs">Inward RTGS</option>
              <option value="imps">Inward IMPS</option>
              <option value="upi">Inward UPI</option>
              <option value="dd">Demand Draft (DD)</option>
              <option value="internal">Internal Book Adjustment</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              UTR / Instrument Ref *
            </label>
            <input
              type="text"
              name="utrReference"
              value={form.utrReference}
              onChange={handleChange}
              required
              maxLength={64}
              placeholder="Bank UTR / DD number"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Remitter Name
            </label>
            <input
              type="text"
              name="remitterName"
              value={form.remitterName}
              onChange={handleChange}
              maxLength={120}
              placeholder="Sender name"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Remitting Bank
            </label>
            <input
              type="text"
              name="remitterBank"
              value={form.remitterBank}
              onChange={handleChange}
              maxLength={120}
              placeholder="Originating bank"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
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
          placeholder="Deposit notes or slip narration"
          className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div className="sticky -bottom-5 -mx-6 mt-2 flex items-center justify-end gap-2.5 border-t border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur-xs z-10">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={submitting || !form.accountId}
          className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-800 transition-colors disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Deposit"}
        </button>
      </div>
    </form>
  );
}
