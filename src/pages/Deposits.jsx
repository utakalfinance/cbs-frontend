import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, RefreshCw, RotateCcw, Search } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";
import DepositForm from "../components/deposits/DepositForm";
import DepositDetails from "../components/deposits/DepositDetails";
import SideDrawer from "../components/common/SideDrawer";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../utils/formatters";
import { TRANSACTION_STATUS_STYLES as statusStyles } from "../utils/statusStyles";

const clearingLabels = {
  pending_clearing: {
    label: "Pending Clearing",
    cls: "text-amber-700",
  },
  cleared: {
    label: "Cleared",
    cls: "text-emerald-700",
  },
  bounced: {
    label: "Bounced",
    cls: "text-rose-700",
  },
};

const INITIAL_FILTERS = {
  search: "",
  status: "",
  paymentMode: "",
  clearingStatus: "",
  reversalStatus: "",
  fromDate: "",
  toDate: "",
};

export default function Deposits() {
  const { user } = useAuth();
  const { can } = usePermission();
  const canApproveDeposits = can("deposits.approve");
  const canCreate = can("deposits.create");

  const [deposits, setDeposits] = useState([]);
  const [summary, setSummary] = useState({
    pendingCount: 0,
    pendingClearingCount: 0,
    pendingClearingAmount: 0,
    reversalPendingCount: 0,
    approvedTodayCashAmount: 0,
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
  const [selectedDeposit, setSelectedDeposit] = useState(null);

  const fetchDeposits = useCallback(
    async (page = 1, activeFilters = filters) => {
      await Promise.resolve();
      setLoading(true);
      setError("");

      try {
        const params = { page, limit: 12 };
        for (const [k, v] of Object.entries(activeFilters)) {
          if (v) params[k] = v;
        }

        const response = await api.get("/deposits", { params });
        setDeposits(response.data.data || []);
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
        setError(err.response?.data?.message || "Unable to load deposits");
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
        const response = await api.get("/deposits", { params });
        if (!cancelled) {
          setError("");
          setDeposits(response.data.data || []);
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
          setError(err.response?.data?.message || "Unable to load deposits");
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
            Deposit Management
          </h1>
          <p className="text-sm text-gray-500">
            Process cash, cheque clearing, and inward bank deposits with KYC/PAN & denomination controls.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchDeposits(pagination.page, filters)}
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
              New Deposit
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
              paymentMode: "cheque",
              clearingStatus: "pending_clearing",
            })
          }
          className="text-left rounded-xl border border-gray-200 bg-white p-4 hover:border-blue-300 transition"
        >
          <p className="text-xs font-medium text-gray-500">Cheque Clearing Hold</p>
          <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
            {formatAmount(summary.pendingClearingAmount)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">
            {summary.pendingClearingCount} cheque(s) in clearing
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
          <p className="text-xs font-medium text-gray-500">Cash Intake Today</p>
          <p className="mt-1 text-xl font-bold text-emerald-700 tabular-nums">
            {formatAmount(summary.approvedTodayCashAmount)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">Approved cash counter receipts</p>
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
              placeholder="Search ref, receipt, cheque #, UTR, account #, or customer..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            name="paymentMode"
            value={filters.paymentMode}
            onChange={handleFilterChange}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All Payment Modes</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="transfer">Inward Transfer / DD</option>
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
            <option value="reversed">Reversed</option>
            <option value="bounced">Bounced</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              name="clearingStatus"
              value={filters.clearingStatus}
              onChange={handleFilterChange}
              className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700"
            >
              <option value="">All Clearing States</option>
              <option value="pending_clearing">Cheque: Pending Clearing</option>
              <option value="cleared">Cheque: Cleared</option>
              <option value="bounced">Cheque: Bounced</option>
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

      {/* Deposit Table */}
      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading deposits...
          </div>
        ) : deposits.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No deposit records found.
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
              {deposits.map((deposit) => {
                const resolvedCustomer =
                  deposit.customer || deposit.account?.customer;
                const branchCode = deposit.account?.branch?.branchCode;

                const makerId = deposit.initiatedBy?._id || deposit.initiatedBy;
                const currentUserId = user?.id || user?._id;
                const isMaker = Boolean(
                  makerId && currentUserId && makerId === currentUserId
                );
                const isSuperAdmin = user?.role === "super_admin";
                const needsReview =
                  canApproveDeposits &&
                  ["pending", "verified"].includes(deposit.status) &&
                  (!isMaker || isSuperAdmin);

                return (
                  <tr key={deposit._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-gray-900">
                        {deposit.depositReference}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        {formatDate(deposit.createdAt)}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-medium text-gray-900">
                        {deposit.account?.accountNumber || "-"}
                      </div>
                      <div className="mt-0.5 text-xs text-gray-600">
                        {resolvedCustomer?.fullName || (
                          <span className="italic text-amber-700">Unlinked Customer</span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-xs">
                      <div className="capitalize font-medium text-gray-900">
                        {deposit.paymentMode}
                        {deposit.paymentMode === "transfer" && deposit.transferRail
                          ? ` (${deposit.transferRail.toUpperCase()})`
                          : ""}
                      </div>
                      {deposit.paymentMode === "cheque" && deposit.chequeNumber && (
                        <div className="mt-0.5 font-mono text-[11px] text-gray-500">
                          #{deposit.chequeNumber}
                        </div>
                      )}
                      {deposit.paymentMode === "transfer" && deposit.utrReference && (
                        <div className="mt-0.5 font-mono text-[11px] text-gray-500">
                          UTR: {deposit.utrReference}
                        </div>
                      )}
                      {deposit.depositorName && (
                        <div className="mt-0.5 text-[11px] text-gray-500">
                          By: {deposit.depositorName}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                      <div>{formatAmount(deposit.amount)}</div>
                      {deposit.panDeclaration && deposit.panDeclaration !== "not_required" && (
                        <div className="mt-0.5 text-[10px] font-medium text-emerald-700">
                          {deposit.panDeclaration === "form_60" ? "Form 60" : "PAN Verified"}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-xs">
                      <div className="font-mono text-gray-700">
                        {deposit.receiptNumber || "-"}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-gray-500">
                        Branch: {branchCode || "—"}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-0.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize font-medium ${
                            statusStyles[deposit.status] || ""
                          }`}
                        >
                          {deposit.status}
                        </span>
                        {deposit.status === "approved" &&
                          deposit.reversalStatus === "pending" && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              Reversal Pending
                            </span>
                          )}
                        {deposit.paymentMode === "cheque" &&
                          deposit.clearingStatus &&
                          clearingLabels[deposit.clearingStatus] && (
                            <span
                              className={`text-[11px] font-medium ${clearingLabels[deposit.clearingStatus].cls}`}
                            >
                              {clearingLabels[deposit.clearingStatus].label}
                            </span>
                          )}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedDeposit(deposit)}
                        title="View deposit & approval actions"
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
              onClick={() => fetchDeposits(pagination.page - 1, filters)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchDeposits(pagination.page + 1, filters)}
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
          title="New Deposit Request"
          subtitle="Record cash, cheque, or inward transfer deposit with maker-checker controls."
          onClose={() => setShowForm(false)}
        >
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs">
            <DepositForm
              onCancel={() => setShowForm(false)}
              onSuccess={() => {
                setShowForm(false);
                fetchDeposits(1, filters);
              }}
            />
          </div>
        </SideDrawer>
      )}

      {selectedDeposit && (
        <SideDrawer
          maxWidth="max-w-3xl"
          title="Deposit Details"
          subtitle={`${selectedDeposit.depositReference || "Deposit"}${selectedDeposit.customer?.fullName ? ` • ${selectedDeposit.customer.fullName}` : ""}`}
          onClose={() => setSelectedDeposit(null)}
        >
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs">
            <DepositDetails
              deposit={selectedDeposit}
              onUpdated={(updated) => {
                setSelectedDeposit(updated);
                fetchDeposits(pagination.page, filters);
              }}
              onClose={() => setSelectedDeposit(null)}
            />
          </div>
        </SideDrawer>
      )}
    </div>
  );
}
