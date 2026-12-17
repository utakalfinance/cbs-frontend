import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import PageHeader from "../components/common/PageHeader";
import SideDrawer from "../components/common/SideDrawer";
import StatusBadge from "../components/common/StatusBadge";
import UnderlineTabs from "../components/common/UnderlineTabs";
import CustomerDetails from "../components/customers/CustomerDetails";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../utils/formatters";

const QUEUE_TABS = [
  { id: "deposits", label: "Deposits", perm: "deposits.view" },
  { id: "withdrawals", label: "Withdrawals", perm: "withdrawals.view" },
  {
    id: "reversals",
    label: "Pending Reversals",
    perm: ["deposits.reverse", "withdrawals.reverse", "transfers.reverse"],
  },
  {
    id: "kyc",
    label: "Pending KYC",
    perm: ["customers.kyc_verify", "customers.view"],
  },
  {
    id: "loans",
    label: "Pending Loans",
    perm: ["loans.approve", "loans.view"],
  },
];

export default function PendingApprovals() {
  const { user } = useAuth();
  const { can } = usePermission();
  const toast = useToast();

  const visibleTabs = QUEUE_TABS.filter((t) =>
    Array.isArray(t.perm) ? t.perm.some((p) => can(p)) : can(t.perm)
  );
  const [activeTab, setActiveTab] = useState(
    () => visibleTabs[0]?.id || "deposits"
  );
  const [queues, setQueues] = useState({
    deposits: [],
    withdrawals: [],
    reversals: [],
    kyc: [],
    loans: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [dialogState, setDialogState] = useState(null);
  const [kycReviewCustomer, setKycReviewCustomer] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const inFlightRef = useRef(false);

  const canViewDeposits = can("deposits.view");
  const canViewWithdrawals = can("withdrawals.view");
  const canReverseDeposits = can("deposits.reverse");
  const canReverseWithdrawals = can("withdrawals.reverse");
  const canReverseTransfers = can("transfers.reverse");
  const canViewPendingKyc = can("customers.kyc_verify") || can("customers.view");
  const canViewPendingLoans = can("loans.approve") || can("loans.view");

  const fetchAllQueues = useCallback(
    async ({ silent = false } = {}) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError("");

        const [depRes, wdRes, depRevRes, wdRevRes, trfRevRes, kycRes, loanRes] =
          await Promise.all([
            canViewDeposits
              ? api.get("/deposits", {
                  params: { status: "pending", page: 1, limit: 50 },
                })
              : Promise.resolve({ data: { data: [] } }),
            canViewWithdrawals
              ? api.get("/withdrawals", {
                  params: { status: "pending", page: 1, limit: 50 },
                })
              : Promise.resolve({ data: { data: [] } }),
            canReverseDeposits
              ? api.get("/deposits", {
                  params: {
                    status: "approved",
                    reversalStatus: "pending",
                    page: 1,
                    limit: 50,
                  },
                })
              : Promise.resolve({ data: { data: [] } }),
            canReverseWithdrawals
              ? api.get("/withdrawals", {
                  params: {
                    status: "approved",
                    reversalStatus: "pending",
                    page: 1,
                    limit: 50,
                  },
                })
              : Promise.resolve({ data: { data: [] } }),
            canReverseTransfers
              ? api.get("/transfers", {
                  params: {
                    status: "approved",
                    reversalStatus: "pending",
                    page: 1,
                    limit: 50,
                  },
                })
              : Promise.resolve({ data: { data: [] } }),
            canViewPendingKyc
              ? api.get("/customers", {
                  params: { kycStatus: "pending", page: 1, limit: 50 },
                })
              : Promise.resolve({ data: { data: [] } }),
            canViewPendingLoans
              ? api.get("/loans", {
                  params: { status: "applied", page: 1, limit: 50 },
                })
              : Promise.resolve({ data: { data: [] } }),
          ]);

        const reversals = [
          ...(depRevRes.data?.data || []).map((d) => ({
            ...d,
            _queueType: "deposits",
          })),
          ...(wdRevRes.data?.data || []).map((w) => ({
            ...w,
            _queueType: "withdrawals",
          })),
          ...(trfRevRes.data?.data || []).map((t) => ({
            ...t,
            _queueType: "transfers",
          })),
        ].sort(
          (a, b) =>
            new Date(b.reversalRequestedAt || b.updatedAt) -
            new Date(a.reversalRequestedAt || a.updatedAt)
        );

        setQueues({
          deposits: depRes.data?.data || [],
          withdrawals: wdRes.data?.data || [],
          reversals,
          kyc: kycRes.data?.data || [],
          loans: loanRes.data?.data || [],
        });
        setSelectedIds([]);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load pending approvals"
        );
      } finally {
        inFlightRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      canViewDeposits,
      canViewWithdrawals,
      canReverseDeposits,
      canReverseWithdrawals,
      canReverseTransfers,
      canViewPendingKyc,
      canViewPendingLoans,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!cancelled) {
        await Promise.resolve();
        await fetchAllQueues();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchAllQueues]);

  const currentUserId = user?.id || user?._id;
  const items = queues[activeTab] || [];
  const totalPending =
    queues.deposits.length +
    queues.withdrawals.length +
    queues.reversals.length +
    queues.kyc.length +
    queues.loans.length;

  const getReference = (item) =>
    item.depositReference ||
    item.withdrawalReference ||
    item.transferReference ||
    item.loanNumber ||
    item.referenceNumber ||
    "-";

  const getAccountSummary = (item) => {
    const type = activeTab === "reversals" ? item._queueType : activeTab;
    if (type === "loans") {
      return `${item.customer?.fullName || "Customer"} (${item.customer?.customerCode || "—"})`;
    }
    if (type === "deposits" || type === "withdrawals") {
      return item.account?.accountNumber || "-";
    }
    const dest =
      item.toAccount?.accountNumber ||
      item.beneficiary?.beneficiaryName ||
      item.externalRecipient?.name ||
      "-";
    return `${item.fromAccount?.accountNumber || "-"} -> ${dest}`;
  };

  const getTypeLabel = (item) => {
    const type = activeTab === "reversals" ? item._queueType : activeTab;
    if (type === "loans") {
      return `${String(item.loanType || "loan").replaceAll("_", " ")} (${item.tenureMonths}m @ ${item.interestRate}%)`;
    }
    const suffix = activeTab === "reversals" ? " reversal" : "";
    if (type === "deposits") return `${item.paymentMode} deposit${suffix}`;
    if (type === "withdrawals") return `${item.withdrawalMode} withdrawal${suffix}`;
    return `${item.paymentRail} transfer${suffix}`;
  };

  const isBlockedByMakerChecker = (item) => {
    if (activeTab === "loans") {
      const makerId = item.appliedBy?._id || item.appliedBy;
      const isMaker = Boolean(
        makerId && currentUserId && makerId === currentUserId
      );
      return isMaker && user?.role !== "super_admin";
    }
    const isReversalTab = activeTab === "reversals";
    const makerId = isReversalTab
      ? item.reversalRequestedBy?._id || item.reversalRequestedBy
      : item.initiatedBy?._id || item.initiatedBy;
    const isMaker = Boolean(
      makerId && currentUserId && makerId === currentUserId
    );
    return isMaker && user?.role !== "super_admin";
  };

  const canApproveQueue = (queue, item) => {
    if (queue === "reversals") {
      if (item?._queueType === "deposits") return canReverseDeposits;
      if (item?._queueType === "withdrawals") return canReverseWithdrawals;
      return canReverseTransfers;
    }
    if (queue === "loans") return can("loans.approve");
    if (queue === "deposits") return can("deposits.approve");
    if (queue === "withdrawals") return can("withdrawals.approve");
    return can("transfers.approve");
  };

  const canRejectQueue = (queue, item) => {
    if (queue === "reversals") {
      return canApproveQueue("reversals", item);
    }
    if (queue === "loans") return can("loans.approve");
    if (queue === "deposits") return can("deposits.reject");
    if (queue === "withdrawals") return can("withdrawals.reject");
    return can("transfers.reject");
  };

  const openSingleConfirm = (item, action) => {
    const isReversal = activeTab === "reversals";
    const isReject = action === "reject";
    setDialogState({
      mode: "single",
      item,
      action,
      isReversal,
      title: isReject
        ? `Reject ${isReversal ? "Reversal Request" : "Transaction"}`
        : `Approve ${isReversal ? "Reversal Request" : "Transaction"}`,
      message: isReject
        ? "Provide an audit reason for rejecting this pending request."
        : "Confirm checker authorization to approve and post this entry to the ledger.",
      tone: isReject ? "danger" : "success",
      confirmLabel: isReject
        ? isReversal
          ? "Reject Reversal"
          : "Reject"
        : isReversal
          ? "Approve Reversal"
          : "Approve & Post",
      requireReason: isReject,
      details: [
        ["Reference", getReference(item)],
        ["Type", getTypeLabel(item)],
        ["Account(s)", getAccountSummary(item)],
        ["Amount", formatAmount(item.principalAmount ?? item.amount)],
      ],
    });
  };

  const openBulkConfirm = (action) => {
    const selectedItems = items.filter((it) => selectedIds.includes(it._id));
    if (!selectedItems.length) return;
    const isReversal = activeTab === "reversals";
    const isReject = action === "reject";
    const totalAmt = selectedItems.reduce(
      (sum, it) => sum + Number(it.principalAmount ?? it.amount ?? 0),
      0
    );

    setDialogState({
      mode: "bulk",
      selectedItems,
      action,
      isReversal,
      title: `${isReject ? "Reject" : "Approve"} ${selectedItems.length} Selected Item(s)`,
      message: isReject
        ? "All selected requests will be rejected with the reason entered below."
        : "All selected requests will be approved and posted sequentially to the ledger.",
      tone: isReject ? "danger" : "success",
      confirmLabel: isReject
        ? `Reject (${selectedItems.length})`
        : `Approve (${selectedItems.length})`,
      requireReason: isReject,
      details: [
        ["Queue", activeTab.toUpperCase()],
        ["Selected Count", `${selectedItems.length} item(s)`],
        ["Combined Amount", formatAmount(totalAmt)],
      ],
    });
  };

  const executeDialogConfirm = async (reason) => {
    if (!dialogState) return;
    const { mode, item, selectedItems, action, isReversal } = dialogState;
    const body = action === "reject" ? { rejectionReason: reason } : undefined;

    try {
      setProcessingId(mode === "single" ? item._id : "bulk");
      setError("");
      setMessage("");

      if (mode === "single") {
        const queueType = isReversal ? item._queueType : activeTab;
        const url = isReversal
          ? `/${queueType}/${item._id}/reverse/${action}`
          : `/${queueType}/${item._id}/${action}`;
        await api.patch(url, body);
        const msg = `${getReference(item)} ${
          action === "approve" ? "approved & posted" : "rejected"
        } successfully.`;
        setMessage(msg);
        toast.success(msg);
      } else {
        let succeeded = 0;
        let failed = 0;
        let lastErr = "";

        for (const target of selectedItems) {
          const queueType = isReversal ? target._queueType : activeTab;
          const url = isReversal
            ? `/${queueType}/${target._id}/reverse/${action}`
            : `/${queueType}/${target._id}/${action}`;
          try {
            await api.patch(url, body);
            succeeded += 1;
          } catch (err) {
            failed += 1;
            lastErr = err.response?.data?.message || lastErr;
          }
        }

        if (succeeded > 0) {
          const msg = `${succeeded} item(s) ${
            action === "approve" ? "approved & posted" : "rejected"
          }.${failed > 0 ? ` ${failed} failed.` : ""}`;
          setMessage(msg);
          if (failed > 0) {
            toast.warning(msg);
          } else {
            toast.success(msg);
          }
        }
        if (failed > 0 && succeeded === 0) {
          const errMsg = lastErr || "Bulk action failed.";
          setError(errMsg);
          toast.error(errMsg);
        } else if (failed > 0 && lastErr) {
          setError(`${failed} item(s) failed: ${lastErr}`);
        }
      }

      setDialogState(null);
      await fetchAllQueues({ silent: true });
      window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} request`);
      setDialogState(null);
    } finally {
      setProcessingId(null);
    }
  };

  const eligibleItems = items.filter(
    (it) => !isBlockedByMakerChecker(it) && canApproveQueue(activeTab, it)
  );
  const allEligibleSelected =
    eligibleItems.length > 0 &&
    eligibleItems.every((it) => selectedIds.includes(it._id));

  const toggleSelectAll = () => {
    if (allEligibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(eligibleItems.map((it) => it._id));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pending Approvals"
        subtitle={`Maker-checker authorization queue across Deposits, Withdrawals, Reversals, KYC, and Loans (${totalPending} pending).`}
        actions={
          <button
            type="button"
            onClick={() => fetchAllQueues({ silent: true })}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        }
      />

      <UnderlineTabs
        activeTab={activeTab}
        onChange={(nextTab) => {
          setActiveTab(nextTab);
          setSelectedIds([]);
        }}
        tabs={visibleTabs.map((t) => ({
          id: t.id,
          label: t.label,
          count: (queues[t.id] || []).length,
        }))}
      />

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
          {message}
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs">
          <span className="font-medium text-blue-900">
            {selectedIds.length} request(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openBulkConfirm("approve")}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
            >
              <CheckCircle size={13} />
              Approve Selected
            </button>
            <button
              type="button"
              onClick={() => openBulkConfirm("reject")}
              className="inline-flex items-center gap-1 rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
            >
              <XCircle size={13} />
              Reject Selected
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Loading pending approvals...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No pending {activeTab === "kyc" ? "KYC verifications" : activeTab} waiting for checker review.
          </div>
        ) : activeTab === "kyc" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">CIF / Membership</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Documents</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((cust) => {
                  const docs = Array.isArray(cust.kycDocuments)
                    ? cust.kycDocuments
                    : [];
                  const verifiedCount = docs.filter(
                    (d) => d.reviewStatus === "verified"
                  ).length;

                  return (
                    <tr
                      key={cust._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <div className="font-mono text-xs font-semibold text-blue-900">
                          {cust.customerCode}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {cust.membershipId || "Walk-in CIF"}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900">
                          {cust.fullName}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                          {cust.phone}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700">
                        {cust.homeBranch?.branchName || "Unassigned"}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        <StatusBadge
                          tone={docs.length > 0 ? "info" : "warning"}
                          label={
                            docs.length > 0
                              ? `${docs.length} uploaded (${verifiedCount} verified)`
                              : "No docs uploaded"
                          }
                        />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(cust.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setKycReviewCustomer(cust)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors"
                        >
                          <ShieldCheck size={13} />
                          Review &amp; Verify KYC
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all eligible rows"
                      checked={allEligibleSelected}
                      disabled={eligibleItems.length === 0}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300"
                    />
                  </th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Account(s)</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Initiated By</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const isReversalTab = activeTab === "reversals";
                  const blockedByMakerChecker = isBlockedByMakerChecker(item);
                  const rowEligible =
                    !blockedByMakerChecker && canApproveQueue(activeTab, item);

                  return (
                    <tr
                      key={item._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${getReference(item)}`}
                          disabled={!rowEligible}
                          checked={selectedIds.includes(item._id)}
                          onChange={() => toggleSelectRow(item._id)}
                          className="rounded border-slate-300 disabled:opacity-35"
                        />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-900">
                        {getReference(item)}
                      </td>
                      <td className="px-4 py-2.5 capitalize text-slate-800">
                        <div>{getTypeLabel(item)}</div>
                        {isReversalTab && item.reversalReason && (
                          <div className="mt-0.5 text-[11px] text-amber-800 normal-case">
                            Reason: {item.reversalReason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                        {getAccountSummary(item)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatAmount(item.principalAmount ?? item.amount)}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700">
                        {activeTab === "loans"
                          ? item.appliedBy?.name || "-"
                          : isReversalTab
                            ? item.reversalRequestedBy?.name || "-"
                            : item.initiatedBy?.name || "-"}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(
                          isReversalTab
                            ? item.reversalRequestedAt || item.updatedAt
                            : item.createdAt
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {blockedByMakerChecker ? (
                          <StatusBadge
                            tone="warning"
                            label="Maker (needs other checker)"
                          />
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canApproveQueue(activeTab, item) && (
                              <button
                                type="button"
                                disabled={processingId === item._id}
                                onClick={() => openSingleConfirm(item, "approve")}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                <CheckCircle size={13} />
                                {isReversalTab ? "Approve Reversal" : "Approve"}
                              </button>
                            )}

                            {canRejectQueue(activeTab, item) && (
                              <button
                                type="button"
                                disabled={processingId === item._id}
                                onClick={() => openSingleConfirm(item, "reject")}
                                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                              >
                                <XCircle size={13} />
                                {isReversalTab ? "Reject Reversal" : "Reject"}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(dialogState)}
        title={dialogState?.title || ""}
        message={dialogState?.message || ""}
        tone={dialogState?.tone || "primary"}
        confirmLabel={dialogState?.confirmLabel || "Confirm"}
        details={dialogState?.details || []}
        requireReason={Boolean(dialogState?.requireReason)}
        reasonLabel="Rejection Reason"
        reasonPlaceholder="Specify reason for rejecting this request..."
        loading={Boolean(processingId)}
        onConfirm={executeDialogConfirm}
        onCancel={() => setDialogState(null)}
      />

      {kycReviewCustomer && (
        <SideDrawer
          variant="drawer"
          maxWidth="max-w-4xl"
          title="KYC Verification & Documents"
          subtitle={`${kycReviewCustomer.fullName} • ${kycReviewCustomer.customerCode}`}
          onClose={() => setKycReviewCustomer(null)}
        >
          <CustomerDetails
            customer={kycReviewCustomer}
            initialTab="kyc"
            onUpdated={(updated) => {
              setKycReviewCustomer(updated);
              fetchAllQueues({ silent: true });
              window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
            }}
            onClose={() => setKycReviewCustomer(null)}
          />
        </SideDrawer>
      )}
    </div>
  );
}
