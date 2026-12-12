import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import WithdrawalForm from "../components/withdrawals/WithdrawalForm";
import WithdrawalDetails from "../components/withdrawals/WithdrawalDetails";
import SideDrawer from "../components/common/SideDrawer";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../utils/formatters";
import { TRANSACTION_STATUS_STYLES as statusStyles } from "../utils/statusStyles";

const INITIAL_FILTERS = {
  search: "",
  status: "",
  withdrawalMode: "",
  reversalStatus: "",
  fromDate: "",
  toDate: "",
};

export default function Withdrawals() {
  const { user } = useAuth();
  const { can } = usePermission();
  const canCreate = can("withdrawals.create");
  const canApproveWithdrawals = can("withdrawals.approve");

  const [withdrawals, setWithdrawals] = useState([]);
  const [summary, setSummary] = useState({
    pendingCount: 0,
    reversalPendingCount: 0,
    approvedTodayCashAmount: 0,
    approvedTodayTotalAmount: 0,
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
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);

  const fetchWithdrawals = useCallback(
    async (page = 1, activeFilters = filters) => {
      await Promise.resolve();
      setLoading(true);
      setError("");

      try {
        const params = { page, limit: 12 };
        for (const [k, v] of Object.entries(activeFilters)) {
          if (v) params[k] = v;
        }

        const response = await api.get("/withdrawals", { params });
        setWithdrawals(response.data.data || []);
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
        setError(
          err.response?.data?.message || "Unable to load withdrawals"
        );
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const params = { page: 1, limit: 12 };
        for (const [k, v] of Object.entries(filters)) {
          if (v) params[k] = v;
        }
        const response = await api.get("/withdrawals", { params });
        if (!cancelled) {
          setError("");
          setWithdrawals(response.data.data || []);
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
          setError(err.response?.data?.message || "Unable to load withdrawals");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filters]);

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
            Withdrawal Management
          </h1>
          <p className="text-sm text-gray-500">
            Process cash, cheque, and DD payouts with withdrawable balance, specimen signature & PAN controls.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchWithdrawals(pagination.page, filters)}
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
              New Withdrawal
            </button>
          )}
        </div>
      </div>

      {/* Teller Operational KPI Strip */}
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
          <p className="text-xs font-medium text-gray-500">Cash Disbursed Today</p>
          <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
            {formatAmount(summary.approvedTodayCashAmount)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">Counter cash payout volume</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Total Payout Today</p>
          <p className="mt-1 text-xl font-bold text-blue-900 tabular-nums">
            {formatAmount(summary.approvedTodayTotalAmount)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">Cash, cheque & DD payouts</p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search & Filters */}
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
              placeholder="Search ref, receipt, cheque #, UTR, payee, account #, or customer..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            name="withdrawalMode"
            value={filters.withdrawalMode}
            onChange={handleFilterChange}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All Withdrawal Modes</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="transfer">DD / Bank Payout</option>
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
            <option value="reversed">Reversed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <div className="flex flex-wrap items-center gap-3">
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

      {/* Withdrawals Table */}
      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading withdrawals...
          </div>
        ) : withdrawals.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No withdrawal records found.
          </div>
        ) : (
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-4 py-3">Reference & Date</th>
                <th className="px-4 py-3">Account & Customer</th>
                <th className="px-4 py-3">Mode / Instrument</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Receipt & Branch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {withdrawals.map((withdrawal) => {
                const resolvedCustomer =
                  withdrawal.customer || withdrawal.account?.customer;
                const branchCode = withdrawal.account?.branch?.branchCode;

                const makerId =
                  withdrawal.initiatedBy?._id || withdrawal.initiatedBy;
                const currentUserId = user?.id || user?._id;
                const isMaker = Boolean(
                  makerId && currentUserId && makerId === currentUserId
                );
                const isSuperAdmin = user?.role === "super_admin";
                const needsReview =
                  canApproveWithdrawals &&
                  withdrawal.status === "pending" &&
                  (!isMaker || isSuperAdmin);

                return (
                  <tr key={withdrawal._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-gray-900">
                        {withdrawal.withdrawalReference}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        {formatDate(withdrawal.createdAt)}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-medium text-gray-900">
                        {withdrawal.account?.accountNumber || "-"}
                      </div>
                      <div className="mt-0.5 text-xs text-gray-600">
                        {resolvedCustomer?.fullName || (
                          <span className="italic text-amber-700">
                            Unlinked Customer
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-xs">
                      <div className="capitalize font-medium text-gray-900">
                        {withdrawal.withdrawalMode}
                        {withdrawal.withdrawalMode === "transfer" &&
                        withdrawal.transferRail
                          ? ` (${withdrawal.transferRail.toUpperCase()})`
                          : ""}
                      </div>
                      {withdrawal.withdrawalMode === "cheque" &&
                        withdrawal.chequeNumber && (
                          <div className="mt-0.5 font-mono text-[11px] text-gray-500">
                            #{withdrawal.chequeNumber}
                          </div>
                        )}
                      {withdrawal.withdrawalMode === "transfer" &&
                        withdrawal.payoutReference && (
                          <div className="mt-0.5 font-mono text-[11px] text-gray-500">
                            Ref: {withdrawal.payoutReference}
                          </div>
                        )}
                      {withdrawal.payeeName && (
                        <div className="mt-0.5 text-[11px] text-gray-500">
                          Payee: {withdrawal.payeeName}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                      <div>{formatAmount(withdrawal.amount)}</div>
                      {withdrawal.signatureVerified && (
                        <div className="mt-0.5 text-[10px] font-medium text-indigo-700">
                          Sig Verified
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-xs">
                      <div className="font-mono text-gray-700">
                        {withdrawal.receiptNumber || "-"}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-gray-500">
                        Branch: {branchCode || "—"}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-0.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize font-medium ${
                            statusStyles[withdrawal.status] || ""
                          }`}
                        >
                          {withdrawal.status}
                        </span>
                        {withdrawal.status === "approved" &&
                          withdrawal.reversalStatus === "pending" && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              Reversal Pending
                            </span>
                          )}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedWithdrawal(withdrawal)}
                        title="View withdrawal & approval actions"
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
              onClick={() => fetchWithdrawals(pagination.page - 1, filters)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchWithdrawals(pagination.page + 1, filters)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <SideDrawer
          maxWidth="max-w-3xl"
          title="New Withdrawal Request"
          subtitle="Process cash, cheque, and DD payouts with withdrawable balance and maker-checker controls."
          onClose={() => setShowForm(false)}
        >
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs">
            <WithdrawalForm
              onCancel={() => setShowForm(false)}
              onSuccess={() => {
                setShowForm(false);
                fetchWithdrawals(1, filters);
              }}
            />
          </div>
        </SideDrawer>
      )}

      {selectedWithdrawal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <div className="no-print mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold text-gray-900">
                Withdrawal Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedWithdrawal(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <WithdrawalDetails
              withdrawal={selectedWithdrawal}
              onUpdated={(updated) => {
                setSelectedWithdrawal(updated);
                fetchWithdrawals(pagination.page, filters);
              }}
              onClose={() => setSelectedWithdrawal(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
