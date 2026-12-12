import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import usePermission from "../hooks/usePermission";
import SideDrawer from "../components/common/SideDrawer";

const formatINR = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

const batchStatusStyles = {
  pending_approval: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-700",
  cancelled: "bg-slate-100 text-slate-600",
};

const entryTypeLabels = {
  savings_deposit: "Savings Deposit",
  rd_installment: "RD Installment",
  loan_emi: "Loan EMI",
};

export default function DailyCollections({ embeddedInPortal = false }) {
  const { user } = useAuth();
  const { can } = usePermission();

  const isAssociate = Boolean(user?.isAssociate || user?.role === "associate");
  const canSubmit = can("daily_collections.submit") || isAssociate;
  const canApprove = can("daily_collections.approve");
  const canViewCommissions = can("commissions.view") || isAssociate;
  const canPayCommissions = can("commissions.pay");
  const canToggleAccess = ["super_admin", "branch_manager"].includes(user?.role);

  const [activeTab, setActiveTab] = useState("batches"); // "batches" | "commissions" | "associates"
  const [batches, setBatches] = useState([]);
  const [batchSummary, setBatchSummary] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });

  const [commissions, setCommissions] = useState([]);
  const [commSummary, setCommSummary] = useState([]);
  const [commStatusFilter, setCommStatusFilter] = useState("");

  const [associates, setAssociates] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  // Drawer states
  const [showNewBatch, setShowNewBatch] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);

  // Batch builder states
  const [selectedAssocKey, setSelectedAssocKey] = useState("");
  const [customAssocName, setCustomAssocName] = useState("");
  const [customAssocMemberId, setCustomAssocMemberId] = useState("");
  const [collectionDate, setCollectionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [batchNotes, setBatchNotes] = useState("");
  const [entries, setEntries] = useState([]);

  // Line item picker states
  const [custQuery, setCustQuery] = useState("");
  const [custResults, setCustResults] = useState([]);
  const [searchingCust, setSearchingCust] = useState(false);
  const [pickedCustomer, setPickedCustomer] = useState(null);
  const [targets, setTargets] = useState({
    savingsAccounts: [],
    recurringDeposits: [],
    loans: [],
  });
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [lineType, setLineType] = useState("savings_deposit");
  const [targetId, setTargetId] = useState("");
  const [lineAmount, setLineAmount] = useState("");
  const [lineReceiptRef, setLineReceiptRef] = useState("");
  const [lineRemarks, setLineRemarks] = useState("");
  const [submittingBatch, setSubmittingBatch] = useState(false);

  // Approval / rejection states
  const [cashHandedOver, setCashHandedOver] = useState("");
  const [approvalRemarks, setApprovalRemarks] = useState("");
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingBatch, setProcessingBatch] = useState(false);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/daily-collections", {
        params: {
          page,
          limit: 15,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setBatches(data.data || []);
      setBatchSummary(data.summary || []);
      setPagination(data.pagination || { totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load collection batches");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  const fetchCommissions = useCallback(async () => {
    if (!canViewCommissions) return;
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/daily-collections/commissions", {
        params: commStatusFilter ? { status: commStatusFilter } : {},
      });
      setCommissions(data.data || []);
      setCommSummary(data.summary || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load commissions");
    } finally {
      setLoading(false);
    }
  }, [canViewCommissions, commStatusFilter]);

  const fetchAssociates = useCallback(async () => {
    try {
      const { data } = await api.get("/daily-collections/associates");
      setAssociates(data.data || []);
    } catch {
      // Non-fatal if associate user cannot list others
    }
  }, []);

  useEffect(() => {
    if (activeTab === "batches") fetchBatches();
    else if (activeTab === "commissions") fetchCommissions();
    else if (activeTab === "associates") {
      setLoading(true);
      fetchAssociates().finally(() => setLoading(false));
    }
  }, [activeTab, fetchBatches, fetchCommissions, fetchAssociates]);

  useEffect(() => {
    if (!isAssociate) {
      fetchAssociates();
    }
  }, [isAssociate, fetchAssociates]);

  // Search customers for collection entry
  useEffect(() => {
    if (!showNewBatch || pickedCustomer) return;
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
  }, [showNewBatch, pickedCustomer, custQuery]);

  const handlePickCustomer = async (customer) => {
    setPickedCustomer(customer);
    setTargetId("");
    setLineAmount("");
    setLoadingTargets(true);
    try {
      const { data } = await api.get("/daily-collections/targets", {
        params: { customerId: customer._id },
      });
      const payload = data.data || {
        savingsAccounts: [],
        recurringDeposits: [],
        loans: [],
      };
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
      setError(err.response?.data?.message || "Failed to load customer accounts");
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
    } else if (nextType === "rd_installment" && targets.recurringDeposits.length > 0) {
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
    setError("");
    if (!pickedCustomer) {
      setError("Pick a customer first.");
      return;
    }
    const amt = Number(lineAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid positive collection amount.");
      return;
    }

    let label = "";
    let commissionPct = 0;
    let extra = {};

    if (lineType === "savings_deposit") {
      const acc = targets.savingsAccounts.find((a) => a._id === targetId);
      if (!acc) {
        setError("Select an active savings account.");
        return;
      }
      label = `${acc.accountNumber} (${acc.productName})`;
      commissionPct = acc.commissionPercent || 0;
      extra = { accountId: acc._id };
    } else if (lineType === "rd_installment") {
      const rd = targets.recurringDeposits.find((r) => r._id === targetId);
      if (!rd) {
        setError("Select an active Recurring Deposit.");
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
        setError("Select a disbursed loan.");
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
    setError("");
    if (entries.length === 0) {
      setError("Add at least one collection line to the batch.");
      return;
    }

    const chosenAssoc = associates.find((a) => a.key === selectedAssocKey) || null;
    if (!isAssociate && !chosenAssoc && !customAssocName.trim()) {
      setError("Select an Associate Member or enter associate name.");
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

      setBanner(data.message || "Collection batch submitted.");
      setShowNewBatch(false);
      setEntries([]);
      setBatchNotes("");
      setSelectedAssocKey("");
      setCustomAssocName("");
      setCustomAssocMemberId("");
      fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit collection batch");
    } finally {
      setSubmittingBatch(false);
    }
  };

  const openBatchDetails = (batch) => {
    setSelectedBatch(batch);
    setCashHandedOver(String((batch.totalAmountPaise || 0) / 100));
    setApprovalRemarks("");
    setRejectMode(false);
    setRejectionReason("");
    setError("");
  };

  const handleApproveBatch = async () => {
    if (!selectedBatch) return;
    try {
      setProcessingBatch(true);
      setError("");
      const { data } = await api.post(
        `/daily-collections/${selectedBatch._id}/approve`,
        {
          cashHandedOver,
          approvalRemarks,
        }
      );
      setSelectedBatch(data.data);
      setBanner(data.message || "Collection batch approved and posted.");
      fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve collection batch");
    } finally {
      setProcessingBatch(false);
    }
  };

  const handleRejectBatch = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    try {
      setProcessingBatch(true);
      setError("");
      const { data } = await api.post(
        `/daily-collections/${selectedBatch._id}/reject`,
        { rejectionReason }
      );
      setSelectedBatch(data.data);
      setRejectMode(false);
      setBanner(data.message || "Batch rejected.");
      fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reject collection batch");
    } finally {
      setProcessingBatch(false);
    }
  };

  const handlePayCommission = async (commId) => {
    try {
      setError("");
      const { data } = await api.post(`/daily-collections/commissions/${commId}/pay`, {
        payoutMode: "cash",
      });
      setBanner(data.message || "Commission paid.");
      fetchCommissions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to pay commission");
    }
  };

  const handleToggleAssociateAccess = async (assoc) => {
    try {
      setError("");
      const nextEnabled = !assoc.collectionAccessEnabled;
      const { data } = await api.post("/daily-collections/associates/toggle", {
        websiteMemberId: assoc.websiteMemberId,
        userId: assoc.userId,
        associateMemberId: assoc.memberId,
        enabled: nextEnabled,
      });
      setBanner(data.message || "Associate collection access updated.");
      fetchAssociates();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update associate collection access"
      );
    }
  };

  const pendingStat = batchSummary.find((s) => s._id === "pending_approval") || {
    count: 0,
    amountPaise: 0,
  };
  const approvedStat = batchSummary.find((s) => s._id === "approved") || {
    count: 0,
    amountPaise: 0,
    commissionPaise: 0,
  };

  const draftTotalRupees = entries.reduce((s, e) => s + Number(e.amount || 0), 0);
  const draftTotalComm = entries.reduce(
    (s, e) => s + Number(e.commissionEstimate || 0),
    0
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {embeddedInPortal ? (
            <>
              <h1 className="text-lg font-semibold text-slate-900">
                Daily Collections &amp; Commissions
              </h1>
              <p className="text-xs text-slate-500">
                Submit daily field collections for Savings, RD, and Loan EMIs and track your commissions.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-gray-900">
                Associate Daily Collections
              </h1>
              <p className="text-sm text-gray-500">
                Record, verify, and settle Associate Member daily field collections into customer ledgers.
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (activeTab === "batches") fetchBatches();
              else if (activeTab === "commissions") fetchCommissions();
              else fetchAssociates();
            }}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canSubmit && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setShowNewBatch(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus size={16} />
              New Daily Collection
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("batches")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === "batches"
              ? "bg-blue-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Collection Batches
        </button>

        {canViewCommissions && (
          <button
            type="button"
            onClick={() => setActiveTab("commissions")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === "commissions"
                ? "bg-blue-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Associate Commissions
          </button>
        )}

        {!embeddedInPortal && !isAssociate && canApprove && (
          <button
            type="button"
            onClick={() => setActiveTab("associates")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === "associates"
                ? "bg-blue-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Associate Members
          </button>
        )}
      </div>

      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner("")}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeTab === "batches" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border bg-white p-4">
              <p className="text-xs font-medium text-gray-500">
                Pending EOD Verification
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-700">
                {pendingStat.count} ({formatINR((pendingStat.amountPaise || 0) / 100)})
              </p>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <p className="text-xs font-medium text-gray-500">
                Approved &amp; Posted
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {approvedStat.count} ({formatINR((approvedStat.amountPaise || 0) / 100)})
              </p>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <p className="text-xs font-medium text-gray-500">
                Accrued Commission (Approved)
              </p>
              <p className="mt-1 text-2xl font-bold text-blue-900">
                {formatINR((approvedStat.commissionPaise || 0) / 100)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border bg-white p-4">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search batch #, associate name, or member ID..."
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-white">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Loading daily collection batches...
              </div>
            ) : batches.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No daily collection batches found.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Batch #</th>
                    <th className="px-4 py-3">Associate Member</th>
                    <th className="px-4 py-3">Date / Source</th>
                    <th className="px-4 py-3">Entries</th>
                    <th className="px-4 py-3">Total Collected</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {batches.map((b) => (
                    <tr key={b._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-900">
                        {b.batchNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{b.associateName}</p>
                        <p className="text-xs text-gray-500">
                          {b.associateMemberId || "Field Associate"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        <p>{formatDate(b.collectionDate)}</p>
                        <p className="text-[11px] text-slate-400">
                          {b.entrySource === "associate_self"
                            ? "Submitted by Associate"
                            : `Entered by ${b.submittedBy?.name || "Staff"}`}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">{b.totalEntriesCount} items</td>
                      <td className="px-4 py-3 font-semibold text-gray-900">
                        {formatINR((b.totalAmountPaise || 0) / 100)}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-blue-900">
                        {formatINR((b.totalCommissionPaise || 0) / 100)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                            batchStatusStyles[b.status] || ""
                          }`}
                        >
                          {b.status?.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openBatchDetails(b)}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
                        >
                          <Eye size={14} />
                          {b.status === "pending_approval" && canApprove
                            ? "Review / Verify"
                            : "View"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                Page {page} of {pagination.totalPages} ({pagination.total} batches)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "commissions" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {["accrued", "paid"].map((st) => {
              const row = commSummary.find((s) => s._id === st) || {
                count: 0,
                commissionPaise: 0,
                collectedPaise: 0,
              };
              return (
                <div key={st} className="rounded-xl border bg-white p-4">
                  <p className="text-xs font-medium text-gray-500 capitalize">
                    {st} Commissions ({row.count})
                  </p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    {formatINR((row.commissionPaise || 0) / 100)}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    On {formatINR((row.collectedPaise || 0) / 100)} collected
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <select
              value={commStatusFilter}
              onChange={(e) => setCommStatusFilter(e.target.value)}
              className="rounded-lg border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Commission Statuses</option>
              <option value="accrued">Accrued (Unpaid)</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-white">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Loading commissions...
              </div>
            ) : commissions.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No associate commissions recorded yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Commission #</th>
                    <th className="px-4 py-3">Associate</th>
                    <th className="px-4 py-3">Customer / Source</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Collected</th>
                    <th className="px-4 py-3 text-right">Rate</th>
                    <th className="px-4 py-3 text-right">Commission</th>
                    <th className="px-4 py-3">Status</th>
                    {canPayCommissions && <th className="px-4 py-3">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {commissions.map((c) => (
                    <tr key={c._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {c.commissionNumber}
                        <p className="text-[11px] text-gray-500">{c.batchNumber}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{c.associateName}</p>
                        <p className="text-xs text-gray-500">{c.associateMemberId}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium">{c.customer?.fullName || "-"}</p>
                        <p className="font-mono text-gray-500">{c.sourceRef}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {entryTypeLabels[c.entryType] || c.entryType}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatINR((c.collectedAmountPaise || 0) / 100)}
                      </td>
                      <td className="px-4 py-3 text-right">{c.commissionPercent}%</td>
                      <td className="px-4 py-3 text-right font-semibold text-blue-900">
                        {formatINR((c.commissionPaise || 0) / 100)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                            c.status === "paid"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      {canPayCommissions && (
                        <td className="px-4 py-3">
                          {c.status === "accrued" ? (
                            <button
                              type="button"
                              onClick={() => handlePayCommission(c._id)}
                              className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                            >
                              Pay Cash
                            </button>
                          ) : (
                            <span className="text-xs text-gray-500">
                              {c.payoutReference || "Settled"}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === "associates" && !embeddedInPortal && !isAssociate && (
        <div className="space-y-3">
          <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
            Associate Members use their <strong>single NetBanking Portal login</strong> (for both their personal accounts and Daily Collections). Manage or reset portal passwords in <strong>Customers</strong>.
          </div>

          <div className="overflow-x-auto rounded-xl border bg-white">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Loading associate members...
              </div>
            ) : associates.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No Associate Members found in the shared Members database yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Member ID</th>
                    <th className="px-4 py-3">Associate Name</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">NetBanking Portal</th>
                    <th className="px-4 py-3">Daily Collection Access</th>
                    {canToggleAccess && <th className="px-4 py-3">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {associates.map((a) => (
                    <tr key={a.key} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-900">
                        {a.memberId || "—"}
                        {a.customerCode && (
                          <p className="text-[11px] font-normal text-gray-500">
                            {a.customerCode}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">{a.name}</td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        <p>{a.email || "-"}</p>
                        <p>{a.mobile || "-"}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {a.hasPortalLogin ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-700">
                            Synced ({a.branchCode || "HO"})
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                            Sync in Members first
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs ${
                            a.collectionAccessEnabled
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {a.collectionAccessEnabled ? "Enabled" : "Disabled"}
                        </span>
                      </td>
                      {canToggleAccess && (
                        <td className="px-4 py-3">
                          {a.hasPortalLogin ? (
                            <button
                              type="button"
                              onClick={() => handleToggleAssociateAccess(a)}
                              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
                            >
                              {a.collectionAccessEnabled
                                ? "Disable Collection"
                                : "Enable Collection"}
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* NEW DAILY COLLECTION BATCH DRAWER */}
      {showNewBatch && (
        <SideDrawer
          maxWidth="max-w-3xl"
          title="New Daily Collection Sheet"
          subtitle="Record field collections for Savings Deposits, RD Installments, and Loan EMIs for Cashier/Manager verification."
          onClose={() => setShowNewBatch(false)}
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
                        setTargets({
                          savingsAccounts: [],
                          recurringDeposits: [],
                          loans: [],
                        });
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
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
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
                onClick={() => setShowNewBatch(false)}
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
      )}

      {/* BATCH DETAILS / APPROVAL DRAWER */}
      {selectedBatch && (
        <SideDrawer
          maxWidth="max-w-3xl"
          title={`Collection Batch ${selectedBatch.batchNumber}`}
          subtitle={`${selectedBatch.associateName}${
            selectedBatch.associateMemberId
              ? ` (${selectedBatch.associateMemberId})`
              : ""
          } • ${formatDate(selectedBatch.collectionDate)}`}
          onClose={() => setSelectedBatch(null)}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border bg-white p-4 text-xs">
              <div>
                <p className="text-gray-500">Status</p>
                <span
                  className={`mt-1 inline-block rounded-full px-2.5 py-0.5 font-medium capitalize ${
                    batchStatusStyles[selectedBatch.status] || ""
                  }`}
                >
                  {selectedBatch.status?.replaceAll("_", " ")}
                </span>
              </div>
              <div>
                <p className="text-gray-500">Total Collected</p>
                <p className="mt-1 text-base font-bold text-gray-900">
                  {formatINR((selectedBatch.totalAmountPaise || 0) / 100)}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Total Commission</p>
                <p className="mt-1 text-base font-bold text-blue-900">
                  {formatINR((selectedBatch.totalCommissionPaise || 0) / 100)}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Submitted By</p>
                <p className="mt-1 font-medium text-gray-900">
                  {selectedBatch.submittedBy?.name || "-"}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border bg-white">
              <div className="border-b bg-gray-50 px-4 py-2.5 text-xs font-semibold text-gray-700">
                Collection Entries ({selectedBatch.entries?.length || 0})
              </div>
              <div className="divide-y divide-gray-100">
                {(selectedBatch.entries || []).map((entry) => (
                  <div
                    key={entry._id || entry.lineNumber}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {entry.lineNumber}. {entry.customer?.fullName || "-"}{" "}
                        <span className="font-mono text-gray-500">
                          ({entry.customer?.customerCode || ""})
                        </span>
                      </p>
                      <p className="text-gray-600">
                        {entryTypeLabels[entry.entryType]} •{" "}
                        <span className="font-mono">{entry.targetRef}</span>
                        {entry.receiptRef ? ` • Slip: ${entry.receiptRef}` : ""}
                        {entry.postedReceiptNumber
                          ? ` • Posted Ref: ${entry.postedReceiptNumber}`
                          : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">
                        {formatINR((entry.amountPaise || 0) / 100)}
                      </p>
                      {entry.commissionPaise > 0 && (
                        <p className="text-[11px] text-blue-800">
                          Comm: {formatINR(entry.commissionPaise / 100)} (
                          {entry.commissionPercent}%)
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selectedBatch.status === "pending_approval" && canApprove && (
              <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
                <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <UserCheck size={16} className="text-emerald-700" />
                  Cashier / Manager EOD Cash Verification
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Physical Cash Received from Associate (INR) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={cashHandedOver}
                      onChange={(e) => setCashHandedOver(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Verification Remarks
                    </label>
                    <input
                      type="text"
                      value={approvalRemarks}
                      onChange={(e) => setApprovalRemarks(e.target.value)}
                      placeholder="Cash tally verified at counter"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={processingBatch}
                    onClick={() => setRejectMode((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <XCircle size={14} />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={processingBatch}
                    onClick={handleApproveBatch}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 size={14} />
                    {processingBatch
                      ? "Posting Entries..."
                      : "Verify Cash & Post All Entries"}
                  </button>
                </div>

                {rejectMode && (
                  <form onSubmit={handleRejectBatch} className="pt-2 border-t space-y-2">
                    <input
                      type="text"
                      required
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Reason for rejecting batch (e.g. cash shortage / wrong receipt)..."
                      className="w-full rounded-lg border border-red-300 px-3 py-2 text-xs"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={processingBatch}
                        className="rounded-lg bg-red-700 px-4 py-1.5 text-xs font-medium text-white"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </SideDrawer>
      )}
    </div>
  );
}
