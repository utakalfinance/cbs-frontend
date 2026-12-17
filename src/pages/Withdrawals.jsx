import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, RefreshCw, RotateCcw, Search } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import WithdrawalForm from "../components/withdrawals/WithdrawalForm";
import WithdrawalDetails from "../components/withdrawals/WithdrawalDetails";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import SideDrawer from "../components/common/SideDrawer";
import StatusBadge from "../components/common/StatusBadge";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../utils/formatters";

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
  const toast = useToast();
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
    <div className="space-y-4">
      <PageHeader
        title="Withdrawal Management"
        subtitle="Process cash, cheque, and DD payouts with withdrawable balance, specimen signature & PAN controls."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchWithdrawals(pagination.page, filters)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            {canCreate && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus size={15} />
                New Withdrawal
              </button>
            )}
          </>
        }
      />

      {/* Teller Operational KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() =>
            setFilters({ ...INITIAL_FILTERS, status: "pending" })
          }
          className="text-left rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Pending Approval
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-amber-700 tabular-nums">
            {summary.pendingCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Click to filter pending</p>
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
          className="text-left rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Pending Reversals
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-red-700 tabular-nums">
            {summary.reversalPendingCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Maker-checker reversal queue</p>
        </button>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Cash Disbursed Today
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-slate-900 tabular-nums">
            {formatAmount(summary.approvedTodayCashAmount)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Counter cash payout volume</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Payout Today
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-blue-900 tabular-nums">
            {formatAmount(summary.approvedTodayTotalAmount)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Cash, cheque &amp; DD payouts</p>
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
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading withdrawals...
          </div>
        ) : withdrawals.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No withdrawal records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Reference &amp; Date</th>
                <th className="px-4 py-2.5">Account &amp; Customer</th>
                <th className="px-4 py-2.5">Mode / Instrument</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5">Receipt &amp; Branch</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Action</th>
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

                    <td className="px-4 py-2.5">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={withdrawal.status} />
                        {withdrawal.status === "approved" &&
                          withdrawal.reversalStatus === "pending" && (
                            <StatusBadge
                              tone="warning"
                              label="Reversal Pending"
                            />
                          )}
                      </div>
                    </td>

                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedWithdrawal(withdrawal)}
                        title="View withdrawal & approval actions"
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                          needsReview
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border border-slate-200 bg-white text-blue-900 hover:bg-blue-50"
                        }`}
                      >
                        <Eye size={13} />
                        <span>{needsReview ? "Review / Approve" : "View"}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
        <Pagination
          embedded
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          label="withdrawals"
          disabled={loading}
          onPageChange={(next) => fetchWithdrawals(next, filters)}
        />
      </div>

      {showForm && (
        <SideDrawer
          maxWidth="max-w-3xl"
          title="New Withdrawal Request"
          subtitle="Process cash, cheque, and DD payouts with withdrawable balance and maker-checker controls."
          onClose={() => setShowForm(false)}
        >
          <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
            <WithdrawalForm
              onCancel={() => setShowForm(false)}
              onSuccess={() => {
                setShowForm(false);
                fetchWithdrawals(1, filters);
                window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
                toast.success("Withdrawal request submitted.");
              }}
            />
          </div>
        </SideDrawer>
      )}

      {selectedWithdrawal && (
        <SideDrawer
          maxWidth="max-w-3xl"
          title="Withdrawal Details"
          subtitle={`${selectedWithdrawal.withdrawalReference || "Withdrawal"}${selectedWithdrawal.customer?.fullName ? ` • ${selectedWithdrawal.customer.fullName}` : ""}`}
          onClose={() => setSelectedWithdrawal(null)}
        >
          <WithdrawalDetails
            withdrawal={selectedWithdrawal}
            onUpdated={(updated) => {
              setSelectedWithdrawal(updated);
              fetchWithdrawals(pagination.page, filters);
              window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
            }}
            onClose={() => setSelectedWithdrawal(null)}
          />
        </SideDrawer>
      )}
    </div>
  );
}
