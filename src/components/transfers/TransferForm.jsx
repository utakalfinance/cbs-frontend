import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Search, Wallet } from "lucide-react";
import api from "../../lib/api";
import { amountToIndianWords } from "../../utils/numberToWords";

const initialForm = {
  fromAccountId: "",
  paymentRail: "internal",
  beneficiaryId: "",
  toAccountId: "",
  recipientName: "",
  recipientAccountNumber: "",
  recipientIfsc: "",
  recipientBankName: "",
  recipientUpiId: "",
  amount: "",
  remarks: "",
};

const RAIL_RULES = {
  internal: { label: "Internal Bank Transfer", hint: "Instant book-to-book settlement (GL same/inter-branch)." },
  neft: { label: "NEFT", hint: "Batch outward clearing via GL 2004 (no minimum/maximum cap)." },
  rtgs: { label: "RTGS", hint: "High-value gross settlement: minimum ₹2,00,000.00 required." },
  imps: { label: "IMPS", hint: "Instant outward rail: maximum ₹5,00,000.00 per transfer." },
  upi: { label: "UPI", hint: "Instant VPA outward rail: maximum ₹1,00,000.00 per transfer." },
};

const formatBalance = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `trf-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function TransferForm({ onSuccess, onCancel }) {
  const [form, setForm] = useState(initialForm);

  const [sourceQuery, setSourceQuery] = useState("");
  const [sourceResults, setSourceResults] = useState([]);
  const [searchingSource, setSearchingSource] = useState(true);
  const [selectedSource, setSelectedSource] = useState(null);
  const [balanceInfo, setBalanceInfo] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  const [destQuery, setDestQuery] = useState("");
  const [destResults, setDestResults] = useState([]);
  const [searchingDest, setSearchingDest] = useState(true);
  const [selectedDest, setSelectedDest] = useState(null);

  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loadingBeneficiaries, setLoadingBeneficiaries] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  // Search debit-eligible source accounts
  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get("/accounts", {
          params: {
            search: sourceQuery.trim() || undefined,
            page: 1,
            limit: 20,
          },
        });
        if (!ignore) {
          const rows = (res.data.data || []).filter(
            (acc) =>
              !["pending", "rejected", "closed", "dormant"].includes(acc.status) &&
              !(acc.status === "frozen" && acc.freezeType !== "credit_freeze")
          );
          setSourceResults(rows);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to search source accounts");
        }
      } finally {
        if (!ignore) setSearchingSource(false);
      }
    }, 220);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [sourceQuery]);

  // Search credit-eligible destination accounts (for internal transfers)
  useEffect(() => {
    if (form.paymentRail !== "internal") return undefined;
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get("/accounts", {
          params: {
            search: destQuery.trim() || undefined,
            page: 1,
            limit: 20,
          },
        });
        if (!ignore) {
          const rows = (res.data.data || []).filter(
            (acc) =>
              acc._id !== form.fromAccountId &&
              !["pending", "rejected", "closed"].includes(acc.status) &&
              !(acc.status === "frozen" && acc.freezeType !== "debit_freeze")
          );
          setDestResults(rows);
        }
      } catch {
        // non-blocking
      } finally {
        if (!ignore) setSearchingDest(false);
      }
    }, 220);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [destQuery, form.paymentRail, form.fromAccountId]);

  const handleSelectSource = async (account) => {
    setSelectedSource(account);
    setBalanceInfo(null);
    setLoadingBalance(true);
    setError("");
    setForm((prev) => ({
      ...prev,
      fromAccountId: account._id,
      beneficiaryId: "",
      toAccountId: prev.toAccountId === account._id ? "" : prev.toAccountId,
    }));
    if (selectedDest?._id === account._id) {
      setSelectedDest(null);
    }

    const custId = account.customer?._id || account.customer;
    try {
      setLoadingBeneficiaries(Boolean(custId));
      const [balRes, benRes] = await Promise.all([
        api.get(`/accounts/${account._id}/balance`),
        custId
          ? api.get("/beneficiaries", {
              params: { customerId: custId, status: "active", limit: 50 },
            })
          : Promise.resolve({ data: { data: [] } }),
      ]);
      setBalanceInfo(balRes.data.data || null);
      setBeneficiaries(benRes.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to verify account balance or beneficiaries"
      );
    } finally {
      setLoadingBalance(false);
      setLoadingBeneficiaries(false);
    }
  };

  const handleSelectDest = (account) => {
    setSelectedDest(account);
    setForm((prev) => ({
      ...prev,
      toAccountId: account._id,
      beneficiaryId: "",
    }));
  };

  const matchingBeneficiaries = useMemo(
    () => beneficiaries.filter((b) => b.transferChannel === form.paymentRail),
    [beneficiaries, form.paymentRail]
  );

  const autoScope = useMemo(() => {
    if (form.paymentRail !== "internal" || !selectedSource || !selectedDest) {
      return null;
    }
    const srcBranch =
      balanceInfo?.branch?._id ||
      selectedSource.branch?._id ||
      selectedSource.branch;
    const dstBranch = selectedDest.branch?._id || selectedDest.branch;
    if (!srcBranch || !dstBranch) return "same_branch";
    return String(srcBranch) === String(dstBranch)
      ? "same_branch"
      : "inter_branch";
  }, [form.paymentRail, selectedSource, selectedDest, balanceInfo]);

  const numericAmount = Number(form.amount) || 0;
  const amountWords = useMemo(
    () => (numericAmount > 0 ? amountToIndianWords(numericAmount) : ""),
    [numericAmount]
  );

  const withdrawableLimit =
    balanceInfo?.withdrawableBalance ?? selectedSource?.balance ?? 0;
  const remainingDailyLimit = balanceInfo?.remainingDailyTransfer ?? Infinity;
  const exceedsWithdrawable =
    Boolean(balanceInfo) && numericAmount > withdrawableLimit;
  const exceedsDailyLimit =
    Boolean(balanceInfo) && numericAmount > remainingDailyLimit;
  const rtgsBelowMin =
    form.paymentRail === "rtgs" && numericAmount > 0 && numericAmount < 200000;
  const impsAboveMax =
    form.paymentRail === "imps" && numericAmount > 500000;
  const upiAboveMax =
    form.paymentRail === "upi" && numericAmount > 100000;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "paymentRail") {
      setSelectedDest(null);
      setForm((prev) => ({
        ...prev,
        paymentRail: value,
        beneficiaryId: "",
        toAccountId: "",
        recipientName: "",
        recipientAccountNumber: "",
        recipientIfsc: "",
        recipientBankName: "",
        recipientUpiId: "",
      }));
      return;
    }

    if (name === "beneficiaryId") {
      if (!value) {
        setForm((prev) => ({
          ...prev,
          beneficiaryId: "",
          toAccountId: prev.paymentRail === "internal" ? prev.toAccountId : "",
        }));
        return;
      }
      const chosen = beneficiaries.find((b) => b._id === value);
      if (chosen) {
        if (chosen.transferChannel === "internal") {
          setSelectedDest(chosen.internalAccount || null);
          setForm((prev) => ({
            ...prev,
            beneficiaryId: value,
            toAccountId: chosen.internalAccount?._id || "",
          }));
        } else {
          setForm((prev) => ({
            ...prev,
            beneficiaryId: value,
            recipientName: chosen.beneficiaryName || "",
            recipientAccountNumber: chosen.accountNumber || "",
            recipientIfsc: chosen.ifscCode || "",
            recipientBankName: chosen.bankName || "",
            recipientUpiId: chosen.upiId || "",
          }));
        }
      }
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.fromAccountId) {
      setError("Please select a source account.");
      return;
    }

    if (
      form.paymentRail === "internal" &&
      form.fromAccountId === form.toAccountId
    ) {
      setError("Source and destination accounts cannot be the same.");
      return;
    }

    if (rtgsBelowMin) {
      setError("RTGS requires a minimum transfer amount of ₹2,00,000.00.");
      return;
    }
    if (impsAboveMax) {
      setError("IMPS transfers cannot exceed ₹5,00,000.00 per transaction.");
      return;
    }
    if (upiAboveMax) {
      setError("UPI transfers cannot exceed ₹1,00,000.00 per transaction.");
      return;
    }

    const payload = {
      fromAccountId: form.fromAccountId,
      paymentRail: form.paymentRail,
      amount: form.amount,
      remarks: form.remarks.trim(),
      ...(form.beneficiaryId ? { beneficiaryId: form.beneficiaryId } : {}),
    };

    if (form.paymentRail === "internal") {
      payload.transferScope = autoScope || "same_branch";
      payload.toAccountId = form.toAccountId;
    } else {
      payload.externalRecipient = {
        name: form.recipientName.trim(),
        accountNumber: form.recipientAccountNumber.trim(),
        ifscCode: form.recipientIfsc.trim().toUpperCase(),
        bankName: form.recipientBankName.trim(),
        upiId: form.recipientUpiId.trim().toLowerCase(),
      };
    }

    try {
      setSubmitting(true);
      const response = await api.post("/transfers", payload, {
        headers: { "Idempotency-Key": idempotencyKey },
      });

      setForm(initialForm);
      setSelectedSource(null);
      setSelectedDest(null);
      setBalanceInfo(null);
      setBeneficiaries([]);
      setIdempotencyKey(createIdempotencyKey());
      onSuccess?.(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create transfer request"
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

      {/* Searchable Source Account Picker */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Source Account (Search by Account #, Name, or CIF)
        </label>

        {selectedSource ? (
          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Wallet size={15} className="text-blue-900" />
                  <span className="font-mono text-sm font-bold text-gray-900">
                    {selectedSource.accountNumber}
                  </span>
                  <span className="rounded-full bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-medium text-blue-900 capitalize">
                    {balanceInfo?.savingsProduct?.productName ||
                      selectedSource.savingsProduct?.productName ||
                      selectedSource.accountType}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-700">
                  Holder:{" "}
                  <span className="font-semibold">
                    {balanceInfo?.customer?.fullName ||
                      selectedSource.customer?.fullName ||
                      "Unlinked Customer"}
                  </span>{" "}
                  • Branch:{" "}
                  <span className="font-mono">
                    {balanceInfo?.branch?.branchCode ||
                      selectedSource.branch?.branchCode ||
                      "—"}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedSource(null);
                  setBalanceInfo(null);
                  setBeneficiaries([]);
                  setForm((prev) => ({
                    ...prev,
                    fromAccountId: "",
                    beneficiaryId: "",
                  }));
                }}
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
              >
                Change
              </button>
            </div>

            {loadingBalance ? (
              <p className="text-xs text-gray-500">
                Checking withdrawable balance & daily transfer limit...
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
                    <p className="text-[11px] text-gray-500">Transfer Limit Left</p>
                    <p className="font-semibold text-blue-900 tabular-nums">
                      {formatBalance(balanceInfo.remainingDailyTransfer)}
                    </p>
                  </div>
                </div>
              )
            )}

            {exceedsWithdrawable && (
              <div className="flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs text-red-800">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Transfer amount exceeds Net Withdrawable Balance ({formatBalance(withdrawableLimit)}).
                </span>
              </div>
            )}

            {!exceedsWithdrawable && exceedsDailyLimit && (
              <div className="flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs text-red-800">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Transfer amount exceeds remaining daily transfer limit ({formatBalance(remainingDailyLimit)}).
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
                value={sourceQuery}
                onChange={(e) => {
                  setSearchingSource(true);
                  setSourceQuery(e.target.value);
                }}
                placeholder="Type source account number (KNB...), customer name, or CIF..."
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="max-h-36 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100 bg-white">
              {searchingSource ? (
                <p className="p-3 text-xs text-gray-500">Searching accounts...</p>
              ) : sourceResults.length === 0 ? (
                <p className="p-3 text-xs text-gray-500">
                  No debit-eligible source accounts found.
                </p>
              ) : (
                sourceResults.map((acc) => (
                  <button
                    key={acc._id}
                    type="button"
                    onClick={() => handleSelectSource(acc)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-blue-50"
                  >
                    <div>
                      <span className="font-mono font-semibold text-gray-900">
                        {acc.accountNumber}
                      </span>{" "}
                      <span className="text-gray-700">
                        — {acc.customer?.fullName || "Unlinked Customer"}
                      </span>
                      <div className="text-[11px] text-gray-500">
                        {acc.accountType} • Branch {acc.branch?.branchCode || "—"}
                      </div>
                    </div>
                    <span className="font-semibold text-gray-900 tabular-nums">
                      {formatBalance(acc.balance ?? 0)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Payment Rail & Customer-Scoped Beneficiary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Payment Rail
          </label>
          <select
            name="paymentRail"
            value={form.paymentRail}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          >
            <option value="internal">Internal Bank Transfer</option>
            <option value="neft">NEFT</option>
            <option value="rtgs">RTGS (Min ₹2,00,000)</option>
            <option value="imps">IMPS (Max ₹5,00,000)</option>
            <option value="upi">UPI (Max ₹1,00,000)</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Customer&apos;s Saved Beneficiary
          </label>
          <select
            name="beneficiaryId"
            value={form.beneficiaryId}
            onChange={handleChange}
            disabled={!selectedSource || loadingBeneficiaries}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm disabled:bg-gray-50"
          >
            <option value="">
              {!selectedSource
                ? "Select source account first"
                : loadingBeneficiaries
                  ? "Loading beneficiaries..."
                  : matchingBeneficiaries.length === 0
                    ? `No saved ${form.paymentRail.toUpperCase()} beneficiaries`
                    : "Enter / search destination manually"}
            </option>
            {matchingBeneficiaries.map((b) => (
              <option key={b._id} value={b._id}>
                {b.beneficiaryName} (
                {b.transferChannel === "upi"
                  ? b.upiId
                  : b.internalAccount?.accountNumber || b.accountNumber}
                )
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
        <span className="font-semibold">{RAIL_RULES[form.paymentRail]?.label}:</span>{" "}
        {RAIL_RULES[form.paymentRail]?.hint}
      </div>

      {/* Destination Section */}
      {form.paymentRail === "internal" ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700">
              Destination Account (Internal)
            </label>
            {autoScope && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  autoScope === "same_branch"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-indigo-100 text-indigo-800"
                }`}
              >
                Auto Scope: {autoScope === "same_branch" ? "Same Branch" : "Inter-Branch"}
              </span>
            )}
          </div>

          {selectedDest ? (
            <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
                <div>
                  <p className="font-mono font-bold text-gray-900">
                    {selectedDest.accountNumber}
                  </p>
                  <p className="text-gray-700">
                    Payee:{" "}
                    <span className="font-semibold">
                      {selectedDest.customer?.fullName || "Account Holder"}
                    </span>{" "}
                    • Branch:{" "}
                    <span className="font-mono">
                      {selectedDest.branch?.branchCode || "—"}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedDest(null);
                  setForm((prev) => ({ ...prev, toAccountId: "", beneficiaryId: "" }));
                }}
                className="rounded border border-emerald-200 bg-white px-2.5 py-1 font-medium text-emerald-800 hover:bg-emerald-50"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  value={destQuery}
                  onChange={(e) => {
                    setSearchingDest(true);
                    setDestQuery(e.target.value);
                  }}
                  placeholder="Search destination account # or payee name..."
                  className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
                />
              </div>

              <div className="max-h-32 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100 bg-white">
                {searchingDest ? (
                  <p className="p-2.5 text-xs text-gray-500">Searching destination accounts...</p>
                ) : destResults.length === 0 ? (
                  <p className="p-2.5 text-xs text-gray-500">
                    No matching credit-eligible destination accounts.
                  </p>
                ) : (
                  destResults.map((acc) => (
                    <button
                      key={acc._id}
                      type="button"
                      onClick={() => handleSelectDest(acc)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-emerald-50"
                    >
                      <div>
                        <span className="font-mono font-semibold text-gray-900">
                          {acc.accountNumber}
                        </span>{" "}
                        <span className="text-gray-700">
                          — {acc.customer?.fullName || "Customer"}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-gray-500">
                        Branch {acc.branch?.branchCode || "—"}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      ) : form.paymentRail === "upi" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Recipient Name *
            </label>
            <input
              type="text"
              name="recipientName"
              value={form.recipientName}
              onChange={handleChange}
              required
              placeholder="Beneficiary full name"
              className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Recipient UPI ID (VPA) *
            </label>
            <input
              type="text"
              name="recipientUpiId"
              value={form.recipientUpiId}
              onChange={handleChange}
              required
              placeholder="name@okbank"
              className="w-full rounded-lg border border-gray-300 p-2.5 text-sm font-mono"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Recipient Name *
            </label>
            <input
              type="text"
              name="recipientName"
              value={form.recipientName}
              onChange={handleChange}
              required
              placeholder="Payee full name"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Beneficiary Account Number *
            </label>
            <input
              type="text"
              name="recipientAccountNumber"
              value={form.recipientAccountNumber}
              onChange={handleChange}
              required
              placeholder="External account #"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              IFSC Code (11 chars) *
            </label>
            <input
              type="text"
              name="recipientIfsc"
              value={form.recipientIfsc}
              onChange={handleChange}
              required
              maxLength={11}
              placeholder="SBIN0001234"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono uppercase"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Beneficiary Bank Name *
            </label>
            <input
              type="text"
              name="recipientBankName"
              value={form.recipientBankName}
              onChange={handleChange}
              required
              placeholder="e.g. State Bank of India"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>
        </div>
      )}

      {/* Amount & Remarks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Amount (INR) *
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
          {rtgsBelowMin && (
            <p className="mt-1 text-[11px] text-red-700 font-medium">
              RTGS requires minimum ₹2,00,000.00.
            </p>
          )}
          {impsAboveMax && (
            <p className="mt-1 text-[11px] text-red-700 font-medium">
              IMPS maximum limit is ₹5,00,000.00.
            </p>
          )}
          {upiAboveMax && (
            <p className="mt-1 text-[11px] text-red-700 font-medium">
              UPI maximum limit is ₹1,00,000.00.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Remarks / Payment Narration
          </label>
          <input
            type="text"
            name="remarks"
            value={form.remarks}
            onChange={handleChange}
            maxLength={250}
            placeholder="Invoice #, purpose, or transfer note"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>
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
            !form.fromAccountId ||
            (form.paymentRail === "internal" && !form.toAccountId) ||
            exceedsWithdrawable ||
            exceedsDailyLimit ||
            rtgsBelowMin ||
            impsAboveMax ||
            upiAboveMax
          }
          className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Transfer"}
        </button>
      </div>
    </form>
  );
}
