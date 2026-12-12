import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import TransferForm from "../components/transfers/TransferForm";
import TransferDetails from "../components/transfers/TransferDetails";
import BeneficiaryManager from "../components/transfers/BeneficiaryManager";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../utils/formatters";
import { TRANSACTION_STATUS_STYLES as statusStyles } from "../utils/statusStyles";

const settlementLabels = {
  queued: { label: "Queued in Clearing", cls: "text-amber-700" },
  settled: { label: "Settled", cls: "text-emerald-700" },
  returned: { label: "Returned / Refunded", cls: "text-rose-700" },
};

const INITIAL_FILTERS = {
  search: "",
  status: "",
  paymentRail: "",
  settlementStatus: "",
  reversalStatus: "",
  fromDate: "",
  toDate: "",
};

export default function Transfers() {
  const { user } = useAuth();
  const { can } = usePermission();

  const [tab, setTab] = useState("transfers"); // "transfers" | "beneficiaries"
  const [transfers, setTransfers] = useState([]);
  const [summary, setSummary] = useState({
    pendingCount: 0,
    queuedSettlementCount: 0,
    queuedSettlementAmount: 0,
    reversalPendingCount: 0,
    approvedTodayVolume: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState(null);

  const canCreate = can("transfers.create");
  const canApproveTransfers = can("transfers.approve");
  const canViewBeneficiaries = can("beneficiaries.view");

  const fetchTransfers = useCallback(
    async (page = 1, activeFilters = filters) => {
      await Promise.resolve();
      setLoading(true);
      setError("");

      try {
        const params = { page, limit: 12 };
        for (const [k, v] of Object.entries(activeFilters)) {
          if (v) params[k] = v;
        }

        const response = await api.get("/transfers", { params });
        setTransfers(response.data.data || []);
        if (response.data.summary) {
          setSummary(response.data.summary);
        }
        setPagination(
          response.data.pagination || {
            page: 1,
            totalPages: 1,
            total: 0,
          }
        );
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load transfers");
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    if (tab !== "transfers") return;
    let cancelled = false;

    (async () => {
      try {
        const params = { page: 1, limit: 12 };
        for (const [k, v] of Object.entries(filters)) {
          if (v) params[k] = v;
        }
        const response = await api.get("/transfers", { params });
        if (!cancelled) {
          setError("");
          setTransfers(response.data.data || []);
          if (response.data.summary) {
            setSummary(response.data.summary);
          }
          setPagination(
            response.data.pagination || {
              page: 1,
              totalPages: 1,
              total: 0,
            }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load transfers");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filters, tab]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Fund Transfers & Payments
          </h1>
          <p className="text-sm text-gray-500">
            Internal book transfers, saved beneficiaries, and outward NEFT / RTGS / IMPS / UPI clearing.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {tab === "transfers" && (
            <>
              <button
                type="button"
                onClick={() => fetchTransfers(pagination.page, filters)}
                className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
              >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>

              {canCreate && (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  <Plus size={16} />
                  New Transfer
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {canViewBeneficiaries && (
        <div className="flex gap-2 border-b border-gray-200 pb-2">
          <button
            type="button"
            onClick={() => setTab("transfers")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === "transfers"
                ? "bg-blue-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Transfer History
          </button>
          <button
            type="button"
            onClick={() => setTab("beneficiaries")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === "beneficiaries"
                ? "bg-blue-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Beneficiaries
          </button>
        </div>
      )}

      {tab === "beneficiaries" ? (
        <BeneficiaryManager />
      ) : (
        <>
          {/* Transfer Operational KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() =>
                setFilters({ ...INITIAL_FILTERS, status: "pending" })
              }
              className="text-left rounded-xl border border-gray-200 bg-white p-4 hover:border-blue-300 transition"
            >
              <p className="text-xs font-medium text-gray-500">Pending Approval</p>
              <p className="mt-1 text-xl font-bold text-amber-700 tabular-nums">
                {summary.pendingCount}
              </p>
              <p className="mt-1 text-[11px] text-gray-400">Click to filter pending</p>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilters({
                  ...INITIAL_FILTERS,
                  status: "approved",
                  settlementStatus: "queued",
                })
              }
              className="text-left rounded-xl border border-gray-200 bg-white p-4 hover:border-blue-300 transition"
            >
              <p className="text-xs font-medium text-gray-500">Outward Clearing Hold</p>
              <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
                {formatAmount(summary.queuedSettlementAmount)}
              </p>
              <p className="mt-1 text-[11px] text-gray-400">
                {summary.queuedSettlementCount} queued for GL 1002 settlement
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilters({
                  ...INITIAL_FILTERS,
                  status: "approved",
                  reversalStatus: "pending",
                })
              }
              className="text-left rounded-xl border border-gray-200 bg-white p-4 hover:border-blue-300 transition"
            >
              <p className="text-xs font-medium text-gray-500">Pending Reversals</p>
              <p className="mt-1 text-xl font-bold text-rose-700 tabular-nums">
                {summary.reversalPendingCount}
              </p>
              <p className="mt-1 text-[11px] text-gray-400">Maker-checker reversal queue</p>
            </button>

            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-medium text-gray-500">Volume Posted Today</p>
              <p className="mt-1 text-xl font-bold text-blue-900 tabular-nums">
                {formatAmount(summary.approvedTodayVolume)}
              </p>
              <p className="mt-1 text-[11px] text-gray-400">Approved internal & outward</p>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Filters */}
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative md:col-span-2">
                <Search
                  size={16}
                  className="absolute left-3 top-3 text-gray-400"
                />
                <input
                  type="text"
                  name="search"
                  value={filters.search}
                  onChange={handleFilterChange}
                  placeholder="Search ref, receipt, UTR, account #, customer, or payee..."
                  className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
                />
              </div>

              <select
                name="paymentRail"
                value={filters.paymentRail}
                onChange={handleFilterChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All Payment Rails</option>
                <option value="internal">Internal</option>
                <option value="neft">NEFT</option>
                <option value="rtgs">RTGS</option>
                <option value="imps">IMPS</option>
                <option value="upi">UPI</option>
              </select>

              <select
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
                <option value="failed">Failed</option>
                <option value="reversed">Reversed</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  name="settlementStatus"
                  value={filters.settlementStatus}
                  onChange={handleFilterChange}
                  className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700"
                >
                  <option value="">All Clearing States</option>
                  <option value="queued">Outward: Queued</option>
                  <option value="settled">Outward: Settled</option>
                  <option value="returned">Outward: Returned</option>
                </select>

                <select
                  name="reversalStatus"
                  value={filters.reversalStatus}
                  onChange={handleFilterChange}
                  className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700"
                >
                  <option value="">All Reversal States</option>
                  <option value="pending">Reversal Pending</option>
                  <option value="approved">Reversal Approved</option>
                  <option value="rejected">Reversal Rejected</option>
                </select>

                <div className="flex items-center gap-1.5 text-xs text-gray-600">
                  <input
                    type="date"
                    name="fromDate"
                    value={filters.fromDate}
                    onChange={handleFilterChange}
                    className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    name="toDate"
                    value={filters.toDate}
                    onChange={handleFilterChange}
                    className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs"
                  />
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                  className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                >
                  <RotateCcw size={13} />
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-white">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Loading transfers...
              </div>
            ) : transfers.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No transfer records found.
              </div>
            ) : (
              <table className="w-full min-w-[1020px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Reference & Date</th>
                    <th className="px-4 py-3">From Account</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Rail & UTR</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Branch</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transfers.map((trf) => {
                    const makerId = trf.initiatedBy?._id || trf.initiatedBy;
                    const currentUserId = user?.id || user?._id;
                    const isMaker = Boolean(
                      makerId && currentUserId && makerId === currentUserId
                    );
                    const isSuperAdmin = user?.role === "super_admin";
                    const needsReview =
                      canApproveTransfers &&
                      trf.status === "pending" &&
                      (!isMaker || isSuperAdmin);

                    return (
                      <tr key={trf._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-semibold text-gray-900">
                            {trf.transferReference}
                          </div>
                          <div className="mt-0.5 text-[11px] text-gray-500">
                            {formatDate(trf.createdAt)}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-medium text-gray-900">
                            {trf.fromAccount?.accountNumber || "-"}
                          </div>
                          <div className="mt-0.5 text-xs text-gray-600">
                            {trf.fromAccount?.customer?.fullName || "-"}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-xs text-gray-700">
                          {trf.paymentRail === "internal" ? (
                            <>
                              <div className="font-mono font-medium text-gray-900">
                                {trf.toAccount?.accountNumber || "-"}
                              </div>
                              <div className="text-gray-500">
                                {trf.toAccount?.customer?.fullName || "Internal"}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="font-medium text-gray-900">
                                {trf.externalRecipient?.name || "-"}
                              </div>
                              <div className="font-mono text-[11px] text-gray-500">
                                {trf.externalRecipient?.upiId ||
                                  `${trf.externalRecipient?.accountNumber || ""} ${trf.externalRecipient?.ifscCode ? `(${trf.externalRecipient.ifscCode})` : ""}`}
                              </div>
                            </>
                          )}
                        </td>

                        <td className="px-4 py-3 text-xs">
                          <div className="uppercase font-semibold text-gray-900">
                            {trf.paymentRail}
                          </div>
                          {trf.utrNumber && (
                            <div className="mt-0.5 font-mono text-[11px] text-indigo-700">
                              UTR: {trf.utrNumber}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                          {formatAmount(trf.amount)}
                        </td>

                        <td className="px-4 py-3 font-mono text-xs text-gray-600">
                          {trf.fromAccount?.branch?.branchCode || "—"}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-0.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs capitalize font-medium ${
                                statusStyles[trf.status] || ""
                              }`}
                            >
                              {trf.status}
                            </span>
                            {trf.status === "approved" &&
                              trf.reversalStatus === "pending" && (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                  Reversal Pending
                                </span>
                              )}
                            {trf.paymentRail !== "internal" &&
                              trf.settlementStatus &&
                              settlementLabels[trf.settlementStatus] && (
                                <span
                                  className={`text-[11px] font-medium ${settlementLabels[trf.settlementStatus].cls}`}
                                >
                                  {settlementLabels[trf.settlementStatus].label}
                                </span>
                              )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedTransfer(trf)}
                            title="View transfer & approval actions"
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                              needsReview
                                ? "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"
                                : "text-blue-700 hover:bg-blue-50"
                            }`}
                          >
                            <Eye size={15} />
                            <span>{needsReview ? "Review / Approve" : "View"}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchTransfers(pagination.page - 1, filters)}
                  className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchTransfers(pagination.page + 1, filters)}
                  className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold text-gray-900">
                New Fund Transfer
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <TransferForm
              onCancel={() => setShowForm(false)}
              onSuccess={() => {
                setShowForm(false);
                fetchTransfers(1, filters);
              }}
            />
          </div>
        </div>
      )}

      {selectedTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <div className="no-print mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold text-gray-900">
                Transfer Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedTransfer(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <TransferDetails
              transfer={selectedTransfer}
              onUpdated={(updated) => {
                setSelectedTransfer(updated);
                fetchTransfers(pagination.page, filters);
              }}
              onClose={() => setSelectedTransfer(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
