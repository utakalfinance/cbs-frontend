import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, RefreshCw, RotateCcw, Search } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import DepositForm from "../components/deposits/DepositForm";
import DepositDetails from "../components/deposits/DepositDetails";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import SideDrawer from "../components/common/SideDrawer";
import StatusBadge from "../components/common/StatusBadge";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../utils/formatters";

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
  const toast = useToast();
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
    <div className="space-y-4">
      <PageHeader
        title="Deposit Management"
        subtitle="Process cash, cheque clearing, and inward bank deposits with KYC/PAN & denomination controls."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchDeposits(pagination.page, filters)}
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
                New Deposit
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
              paymentMode: "cheque",
              clearingStatus: "pending_clearing",
            })
          }
          className="text-left rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Cheque Clearing Hold
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-slate-900 tabular-nums">
            {formatAmount(summary.pendingClearingAmount)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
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
            Cash Intake Today
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-emerald-700 tabular-nums">
            {formatAmount(summary.approvedTodayCashAmount)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Approved cash counter receipts</p>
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
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading deposits...
          </div>
        ) : deposits.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No deposit records found.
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

                    <td className="px-4 py-2.5">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={deposit.status} />
                        {deposit.status === "approved" &&
                          deposit.reversalStatus === "pending" && (
                            <StatusBadge
                              tone="warning"
                              label="Reversal Pending"
                            />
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

                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedDeposit(deposit)}
                        title="View deposit & approval actions"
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
          label="deposits"
          disabled={loading}
          onPageChange={(next) => fetchDeposits(next, filters)}
        />
      </div>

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
                window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
                toast.success("Deposit request submitted.");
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
          <DepositDetails
            deposit={selectedDeposit}
            onUpdated={(updated) => {
              setSelectedDeposit(updated);
              fetchDeposits(pagination.page, filters);
              window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
            }}
            onClose={() => setSelectedDeposit(null)}
          />
        </SideDrawer>
      )}
    </div>
  );
}
