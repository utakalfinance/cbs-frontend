import { useEffect, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import api from "../../lib/api";
import SideDrawer from "../common/SideDrawer";
import { entryTypeLabels, formatINR } from "./dailyCollectionsUtils";

const EMPTY_TARGETS = {
  savingsAccounts: [],
  recurringDeposits: [],
  loans: [],
};

export default function NewCollectionBatchDrawer({
  isAssociate,
  user,
  associates,
  onClose,
  onError,
  onSubmitted,
}) {
  const [selectedAssocKey, setSelectedAssocKey] = useState("");
  const [customAssocName, setCustomAssocName] = useState("");
  const [customAssocMemberId, setCustomAssocMemberId] = useState("");
  const [collectionDate, setCollectionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [batchNotes, setBatchNotes] = useState("");
  const [entries, setEntries] = useState([]);

  const [custQuery, setCustQuery] = useState("");
  const [custResults, setCustResults] = useState([]);
  const [searchingCust, setSearchingCust] = useState(false);
  const [pickedCustomer, setPickedCustomer] = useState(null);
  const [targets, setTargets] = useState(EMPTY_TARGETS);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [lineType, setLineType] = useState("savings_deposit");
  const [targetId, setTargetId] = useState("");
  const [lineAmount, setLineAmount] = useState("");
  const [lineReceiptRef, setLineReceiptRef] = useState("");
  const [lineRemarks, setLineRemarks] = useState("");
  const [submittingBatch, setSubmittingBatch] = useState(false);

  useEffect(() => {
    if (pickedCustomer) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setSearchingCust(true);
        const { data } = await api.get("/daily-collections/targets", {
          params: { search: custQuery.trim() },
        });
        if (!cancelled) setCustResults(data.data?.customers || []);
      } catch {
        if (!cancelled) setCustResults([]);
      } finally {
        if (!cancelled) setSearchingCust(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pickedCustomer, custQuery]);

  const handlePickCustomer = async (customer) => {
    setPickedCustomer(customer);
    setTargetId("");
    setLineAmount("");
    setLoadingTargets(true);
    try {
      const { data } = await api.get("/daily-collections/targets", {
        params: { customerId: customer._id },
      });
      const payload = data.data || EMPTY_TARGETS;
      setTargets(payload);

      if (payload.savingsAccounts?.length > 0) {
        setLineType("savings_deposit");
        setTargetId(payload.savingsAccounts[0]._id);
      } else if (payload.recurringDeposits?.length > 0) {
        setLineType("rd_installment");
        setTargetId(payload.recurringDeposits[0]._id);
        setLineAmount(String(payload.recurringDeposits[0].amount));
      } else if (payload.loans?.length > 0) {
        setLineType("loan_emi");
        setTargetId(payload.loans[0]._id);
        setLineAmount(String(payload.loans[0].totalDue));
      }
    } catch (err) {
      onError(err.response?.data?.message || "Failed to load customer accounts");
    } finally {
      setLoadingTargets(false);
    }
  };

  const handleChangeLineType = (nextType) => {
    setLineType(nextType);
    setTargetId("");
    setLineAmount("");
    if (nextType === "savings_deposit" && targets.savingsAccounts.length > 0) {
      setTargetId(targets.savingsAccounts[0]._id);
    } else if (
      nextType === "rd_installment" &&
      targets.recurringDeposits.length > 0
    ) {
      setTargetId(targets.recurringDeposits[0]._id);
      setLineAmount(String(targets.recurringDeposits[0].amount));
    } else if (nextType === "loan_emi" && targets.loans.length > 0) {
      setTargetId(targets.loans[0]._id);
      setLineAmount(String(targets.loans[0].totalDue));
    }
  };

  const handleSelectTarget = (id) => {
    setTargetId(id);
    if (lineType === "rd_installment") {
      const rd = targets.recurringDeposits.find((r) => r._id === id);
      setLineAmount(rd ? String(rd.amount) : "");
    } else if (lineType === "loan_emi") {
      const loan = targets.loans.find((l) => l._id === id);
      setLineAmount(loan ? String(loan.totalDue) : "");
    }
  };

  const handleAddLine = () => {
    onError("");
    if (!pickedCustomer) {
      onError("Pick a customer first.");
      return;
    }
    const amt = Number(lineAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onError("Enter a valid positive collection amount.");
      return;
    }

    let label = "";
    let commissionPct = 0;
    let extra = {};

    if (lineType === "savings_deposit") {
      const acc = targets.savingsAccounts.find((a) => a._id === targetId);
      if (!acc) {
        onError("Select an active savings account.");
        return;
      }
      label = `${acc.accountNumber} (${acc.productName})`;
      commissionPct = acc.commissionPercent || 0;
      extra = { accountId: acc._id };
    } else if (lineType === "rd_installment") {
      const rd = targets.recurringDeposits.find((r) => r._id === targetId);
      if (!rd) {
        onError("Select an active Recurring Deposit.");
        return;
      }
      label = `${rd.rdNumber} (Inst #${rd.nextInstallmentNumber})`;
      commissionPct = rd.commissionPercent || 0;
      extra = {
        recurringDepositId: rd._id,
        rdInstallmentNumber: rd.nextInstallmentNumber,
      };
    } else if (lineType === "loan_emi") {
      const loan = targets.loans.find((l) => l._id === targetId);
      if (!loan) {
        onError("Select a disbursed loan.");
        return;
      }
      label = `${loan.loanNumber} (EMI #${loan.nextInstallmentNumber})`;
      commissionPct = loan.commissionPercent || 0;
      extra = {
        loanId: loan._id,
        loanInstallmentNumber: loan.nextInstallmentNumber,
      };
    }

    setEntries((prev) => [
      ...prev,
      {
        customerId: pickedCustomer._id,
        customerLabel: `${pickedCustomer.fullName} (${pickedCustomer.customerCode})`,
        entryType: lineType,
        targetLabel: label,
        amount: amt,
        commissionPercent: commissionPct,
        commissionEstimate: Math.round(amt * (commissionPct / 100) * 100) / 100,
        receiptRef: lineReceiptRef.trim(),
        remarks: lineRemarks.trim(),
        ...extra,
      },
    ]);

    setPickedCustomer(null);
    setCustQuery("");
    setTargetId("");
    setLineAmount("");
    setLineReceiptRef("");
    setLineRemarks("");
  };

  const handleSubmitBatch = async (e) => {
    e.preventDefault();
    onError("");
    if (entries.length === 0) {
      onError("Add at least one collection line to the batch.");
      return;
    }

    const chosenAssoc = associates.find((a) => a.key === selectedAssocKey) || null;
    if (!isAssociate && !chosenAssoc && !customAssocName.trim()) {
      onError("Select an Associate Member or enter associate name.");
      return;
    }

    try {
      setSubmittingBatch(true);
      const { data } = await api.post("/daily-collections", {
        collectionDate,
        associateUserId: chosenAssoc?.userId || undefined,
        associateMemberId:
          chosenAssoc?.memberId || customAssocMemberId.trim() || undefined,
        associateName: chosenAssoc?.name || customAssocName.trim() || undefined,
        associateMobile: chosenAssoc?.mobile || undefined,
        notes: batchNotes.trim(),
        entries,
      });

      onSubmitted(data.message || "Collection batch submitted.");
    } catch (err) {
      onError(err.response?.data?.message || "Failed to submit collection batch");
    } finally {
      setSubmittingBatch(false);
    }
  };

  const draftTotalRupees = entries.reduce((s, e) => s + Number(e.amount || 0), 0);
  const draftTotalComm = entries.reduce(
    (s, e) => s + Number(e.commissionEstimate || 0),
    0
  );

  return (
    <SideDrawer
      maxWidth="max-w-3xl"
      title="New Daily Collection Sheet"
      subtitle="Record field collections for Savings Deposits, RD Installments, and Loan EMIs for Cashier/Manager verification."
      onClose={onClose}
    >
      <form onSubmit={handleSubmitBatch} className="space-y-4">
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">
            1. Associate &amp; Collection Date
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isAssociate ? (
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs">
                <p className="text-slate-500">Logged-in Associate</p>
                <p className="font-semibold text-blue-900">
                  {user?.name}{" "}
                  {user?.associateMemberId ? `(${user.associateMemberId})` : ""}
                </p>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Associate Member *
                </label>
                <select
                  value={selectedAssocKey}
                  onChange={(e) => setSelectedAssocKey(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="">
                    {associates.length > 0
                      ? "Select Associate Member (or enter manually below)..."
                      : "Enter associate details manually below"}
                  </option>
                  {associates.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.name} {a.memberId ? `(${a.memberId})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Collection Date *
              </label>
              <input
                type="date"
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {!isAssociate && !selectedAssocKey && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <input
                type="text"
                value={customAssocName}
                onChange={(e) => setCustomAssocName(e.target.value)}
                placeholder="Manual Associate Name *"
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={customAssocMemberId}
                onChange={(e) => setCustomAssocMemberId(e.target.value)}
                placeholder="Associate Member ID (optional, e.g. NUF-M-0005)"
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase"
              />
            </div>
          )}
        </div>

        {/* Line Item Builder */}
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">
            2. Add Collection Entry
          </h3>

          {!pickedCustomer ? (
            <div className="space-y-2">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={custQuery}
                  onChange={(e) => setCustQuery(e.target.value)}
                  placeholder="Search active customer by name, CIF code, or phone..."
                  className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <div className="max-h-36 overflow-y-auto rounded-lg border divide-y divide-gray-100">
                {searchingCust ? (
                  <p className="p-3 text-xs text-gray-500">Searching...</p>
                ) : custResults.length === 0 ? (
                  <p className="p-3 text-xs text-gray-500">
                    No active customers matched.
                  </p>
                ) : (
                  custResults.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => handlePickCustomer(c)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left text-xs hover:bg-blue-50"
                    >
                      <span>
                        <strong>{c.fullName}</strong>{" "}
                        <span className="font-mono text-blue-900">
                          ({c.customerCode})
                        </span>
                      </span>
                      <span className="text-gray-500">{c.phone}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs">
                <div>
                  <p className="font-semibold text-gray-900">
                    {pickedCustomer.fullName} ({pickedCustomer.customerCode})
                  </p>
                  <p className="text-slate-600">{pickedCustomer.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPickedCustomer(null);
                    setTargets(EMPTY_TARGETS);
                  }}
                  className="rounded border border-blue-200 bg-white px-2.5 py-1 font-medium text-blue-900"
                >
                  Change
                </button>
              </div>

              {loadingTargets ? (
                <p className="text-xs text-gray-500">
                  Loading customer accounts, RDs, and loans...
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Collection Type
                      </label>
                      <select
                        value={lineType}
                        onChange={(e) => handleChangeLineType(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      >
                        <option value="savings_deposit">
                          Savings Deposit ({targets.savingsAccounts.length})
                        </option>
                        <option value="rd_installment">
                          RD Installment ({targets.recurringDeposits.length})
                        </option>
                        <option value="loan_emi">
                          Loan EMI ({targets.loans.length})
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Target Account / RD / Loan
                      </label>
                      <select
                        value={targetId}
                        onChange={(e) => handleSelectTarget(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      >
                        <option value="">Select target...</option>
                        {lineType === "savings_deposit" &&
                          targets.savingsAccounts.map((a) => (
                            <option key={a._id} value={a._id}>
                              {a.accountNumber} — {a.productName}
                            </option>
                          ))}
                        {lineType === "rd_installment" &&
                          targets.recurringDeposits.map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.rdNumber} (Inst #{r.nextInstallmentNumber} • ₹
                              {r.amount})
                            </option>
                          ))}
                        {lineType === "loan_emi" &&
                          targets.loans.map((l) => (
                            <option key={l._id} value={l._id}>
                              {l.loanNumber} (EMI #{l.nextInstallmentNumber} • ₹
                              {l.totalDue})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Amount Collected (INR)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        value={lineAmount}
                        onChange={(e) => setLineAmount(e.target.value)}
                        readOnly={lineType === "rd_installment"}
                        placeholder="e.g. 500"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm read-only:bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={lineReceiptRef}
                      onChange={(e) => setLineReceiptRef(e.target.value)}
                      placeholder="Field slip / receipt ref (optional)"
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={lineRemarks}
                      onChange={(e) => setLineRemarks(e.target.value)}
                      placeholder="Remarks (optional)"
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddLine}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                    >
                      <Plus size={14} />
                      Add Line to Batch
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Batch Entries Preview */}
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              3. Batch Summary ({entries.length} entries)
            </h3>
            <div className="text-xs font-semibold text-blue-900">
              Total: {formatINR(draftTotalRupees)} • Est. Comm:{" "}
              {formatINR(draftTotalComm)}
            </div>
          </div>

          {entries.length === 0 ? (
            <p className="text-xs text-gray-500">
              No collection entries added yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 rounded-lg border">
              {entries.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {idx + 1}. {item.customerLabel}
                    </p>
                    <p className="text-gray-500">
                      {entryTypeLabels[item.entryType]} • {item.targetLabel}
                      {item.commissionPercent > 0
                        ? ` • Comm ${item.commissionPercent}% (${formatINR(
                            item.commissionEstimate
                          )})`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-semibold text-gray-900">
                      {formatINR(item.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEntries((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <textarea
            rows={2}
            value={batchNotes}
            onChange={(e) => setBatchNotes(e.target.value)}
            placeholder="Collection sheet notes (route, cash bag #, remarks)..."
            className="w-full rounded-lg border border-gray-300 p-2.5 text-xs"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border bg-white px-4 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submittingBatch || entries.length === 0}
            className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {submittingBatch ? "Submitting..." : "Submit Collection Batch"}
          </button>
        </div>
      </form>
    </SideDrawer>
  );
}
