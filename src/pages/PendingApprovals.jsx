import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle, XCircle, RefreshCw } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../utils/formatters";

const QUEUE_TABS = [
  { id: "deposits", label: "Deposits", perm: "deposits.view" },
  { id: "withdrawals", label: "Withdrawals", perm: "withdrawals.view" },
  { id: "transfers", label: "Fund Transfers", perm: "transfers.view" },
  {
    id: "reversals",
    label: "Pending Reversals",
    perm: ["deposits.reverse", "withdrawals.reverse", "transfers.reverse"],
  },
];

export default function PendingApprovals() {
  const { user } = useAuth();
  const { can } = usePermission();

  const visibleTabs = QUEUE_TABS.filter((t) =>
    Array.isArray(t.perm) ? t.perm.some((p) => can(p)) : can(t.perm)
  );
  const [activeTab, setActiveTab] = useState(
    () => visibleTabs[0]?.id || "deposits"
  );
  const [queues, setQueues] = useState({
    deposits: [],
    withdrawals: [],
    transfers: [],
    reversals: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const inFlightRef = useRef(false);

  const canViewDeposits = can("deposits.view");
  const canViewWithdrawals = can("withdrawals.view");
  const canViewTransfers = can("transfers.view");
  const canReverseDeposits = can("deposits.reverse");
  const canReverseWithdrawals = can("withdrawals.reverse");
  const canReverseTransfers = can("transfers.reverse");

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

        const [depRes, wdRes, trfRes, depRevRes, wdRevRes, trfRevRes] =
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
            canViewTransfers
              ? api.get("/transfers", {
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
          transfers: trfRes.data?.data || [],
          reversals,
        });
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
      canViewTransfers,
      canReverseDeposits,
      canReverseWithdrawals,
      canReverseTransfers,
    ]
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const [depRes, wdRes, trfRes, depRevRes, wdRevRes, trfRevRes] =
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
            canViewTransfers
              ? api.get("/transfers", {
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
          ]);

        if (cancelled) return;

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

        setError("");
        setQueues({
          deposits: depRes.data?.data || [],
          withdrawals: wdRes.data?.data || [],
          transfers: trfRes.data?.data || [],
          reversals,
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load pending approvals"
          );
        }
      } finally {
        inFlightRef.current = false;
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    canViewDeposits,
    canViewWithdrawals,
    canViewTransfers,
    canReverseDeposits,
    canReverseWithdrawals,
    canReverseTransfers,
  ]);

  const handleAction = async (queueType, id, action) => {
    let body;
    if (action === "reject") {
      const reason = window.prompt("Enter the rejection reason:");
      if (!reason?.trim()) return;
      body = { rejectionReason: reason.trim() };
    } else {
      const confirmed = window.confirm(
        `Approve and post this ${queueType.slice(0, -1)} request?`
      );
      if (!confirmed) return;
    }

    try {
      setProcessingId(id);
      setError("");
      setMessage("");
      await api.patch(`/${queueType}/${id}/${action}`, body);
      setMessage(
        `${queueType.slice(0, -1)} ${action === "approve" ? "approved & posted" : "rejected"} successfully.`
      );
      await fetchAllQueues({ silent: true });
    } catch (err) {
      setError(
        err.response?.data?.message || `Failed to ${action} item`
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleReversalAction = async (item, action) => {
    const queueType = item._queueType;
    let body;
    if (action === "reject") {
      const reason = window.prompt("Enter the reversal rejection reason:");
      if (!reason?.trim()) return;
      body = { rejectionReason: reason.trim() };
    } else {
      const confirmed = window.confirm(
        `Approve and execute this ${queueType.slice(0, -1)} reversal?`
      );
      if (!confirmed) return;
    }

    try {
      setProcessingId(item._id);
      setError("");
      setMessage("");
      await api.patch(`/${queueType}/${item._id}/reverse/${action}`, body);
      setMessage(
        `${queueType.slice(0, -1)} reversal ${action === "approve" ? "approved & executed" : "rejected"} successfully.`
      );
      await fetchAllQueues({ silent: true });
    } catch (err) {
      setError(
        err.response?.data?.message || `Failed to ${action} reversal`
      );
    } finally {
      setProcessingId(null);
    }
  };

  const currentUserId = user?.id || user?._id;
  const items = queues[activeTab] || [];
  const totalPending =
    queues.deposits.length +
    queues.withdrawals.length +
    queues.transfers.length +
    queues.reversals.length;

  const getReference = (item) =>
    item.depositReference ||
    item.withdrawalReference ||
    item.transferReference ||
    item.referenceNumber ||
    "-";

  const getAccountSummary = (item) => {
    const type = activeTab === "reversals" ? item._queueType : activeTab;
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
    const suffix = activeTab === "reversals" ? " reversal" : "";
    if (type === "deposits") return `${item.paymentMode} deposit${suffix}`;
    if (type === "withdrawals") return `${item.withdrawalMode} withdrawal${suffix}`;
    return `${item.paymentRail} transfer${suffix}`;
  };

  const canApproveQueue = (queue, item) => {
    if (queue === "reversals") {
      if (item?._queueType === "deposits") return canReverseDeposits;
      if (item?._queueType === "withdrawals") return canReverseWithdrawals;
      return canReverseTransfers;
    }
    if (queue === "deposits") return can("deposits.approve");
    if (queue === "withdrawals") return can("withdrawals.approve");
    return can("transfers.approve");
  };

  const canRejectQueue = (queue, item) => {
    if (queue === "reversals") {
      return canApproveQueue("reversals", item);
    }
    if (queue === "deposits") return can("deposits.reject");
    if (queue === "withdrawals") return can("withdrawals.reject");
    return can("transfers.reject");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Pending Approvals
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Unified checker queue across Deposits, Withdrawals, Fund Transfers, and Reversals ({totalPending} pending).
          </p>
        </div>

        <button
          onClick={() => fetchAllQueues({ silent: true })}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b pb-3">
        {visibleTabs.map((tab) => {
          const count = (queues[tab.id] || []).length;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "bg-blue-900 text-white"
                  : "bg-white border text-gray-700 hover:bg-blue-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading pending approvals...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No pending {activeTab} waiting for approval.
          </div>
        ) : (
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Account(s)</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Initiated By</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {items.map((item) => {
                const isReversalTab = activeTab === "reversals";
                const makerId = isReversalTab
                  ? item.reversalRequestedBy?._id || item.reversalRequestedBy
                  : item.initiatedBy?._id || item.initiatedBy;
                const isMaker = Boolean(
                  makerId && currentUserId && makerId === currentUserId
                );
                const blockedByMakerChecker =
                  isMaker && user?.role !== "super_admin";

                return (
                  <tr key={item._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-gray-900">
                      {getReference(item)}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      <div>{getTypeLabel(item)}</div>
                      {isReversalTab && item.reversalReason && (
                        <div className="mt-0.5 text-[11px] text-amber-800 normal-case">
                          Reason: {item.reversalReason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {getAccountSummary(item)}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatAmount(item.amount)}
                    </td>
                    <td className="px-4 py-3">
                      {isReversalTab
                        ? item.reversalRequestedBy?.name || "-"
                        : item.initiatedBy?.name || "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {formatDate(
                        isReversalTab
                          ? item.reversalRequestedAt || item.updatedAt
                          : item.createdAt
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {blockedByMakerChecker ? (
                        <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs text-amber-800">
                          Maker (needs other checker)
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          {canApproveQueue(activeTab, item) && (
                            <button
                              disabled={processingId === item._id}
                              onClick={() =>
                                isReversalTab
                                  ? handleReversalAction(item, "approve")
                                  : handleAction(activeTab, item._id, "approve")
                              }
                              className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              <CheckCircle size={14} />
                              {isReversalTab ? "Approve Reversal" : "Approve"}
                            </button>
                          )}

                          {canRejectQueue(activeTab, item) && (
                            <button
                              disabled={processingId === item._id}
                              onClick={() =>
                                isReversalTab
                                  ? handleReversalAction(item, "reject")
                                  : handleAction(activeTab, item._id, "reject")
                              }
                              className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              <XCircle size={14} />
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
        )}
      </div>
    </div>
  );
}
