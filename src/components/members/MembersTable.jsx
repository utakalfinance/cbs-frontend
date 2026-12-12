import { Eye, RefreshCw, Search, X } from "lucide-react";
import {
  EMAIL_BADGES,
  formatCurrency,
  formatDate,
  KYC_BADGES,
  STATUS_BADGES,
  SYNC_BADGES,
} from "./membersUtils";

export default function MembersTable({
  members,
  pagination,
  loading,
  canSync,
  syncingMemberId,
  searchInput,
  onSearchInputChange,
  syncStatus,
  onSyncStatusChange,
  status,
  onStatusChange,
  credentialsEmailStatus,
  onCredentialsEmailStatusChange,
  hasActiveFilters,
  onClearFilters,
  onRefresh,
  page,
  onPageChange,
  onViewMember,
  onSyncSingle,
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
      <div className="flex flex-wrap gap-3 p-4 border-b border-slate-200/80 bg-slate-50/40">
        <div className="relative flex-1 min-w-56">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Search member ID, name, phone, email, UTR, PAN..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={syncStatus}
          onChange={(e) => onSyncStatusChange(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All CBS Sync</option>
          <option value="synced">Synced to CBS</option>
          <option value="pending_sync">Pending Sync</option>
          <option value="ineligible">Ineligible</option>
        </select>

        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Website Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>

        <select
          value={credentialsEmailStatus}
          onChange={(e) => onCredentialsEmailStatusChange(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Email Status</option>
          <option value="sent">Email Sent</option>
          <option value="pending">Email Pending</option>
          <option value="failed">Email Failed</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <X size={15} />
            Clear
          </button>
        )}

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500">
          Loading website members...
        </div>
      ) : members.length === 0 ? (
        <div className="p-12 text-center text-gray-500">
          No website members found matching your filters.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50/70 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Membership &amp; Shares</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Website / Email</th>
                <th className="px-4 py-3">CBS Sync &amp; KYC</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {members.map((m) => {
                const isSyncingThis =
                  syncingMemberId === String(m._id) ||
                  syncingMemberId === String(m.memberId);

                return (
                  <tr key={m._id || m.memberId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-gray-900">
                        {m.name || "Unnamed Member"}
                      </p>
                      <p className="text-xs font-mono text-blue-900 mt-0.5">
                        {m.memberId || "No Member ID"}
                      </p>
                      {m.applicationRefId && (
                        <p className="text-[11px] text-slate-400">
                          App: {m.applicationRefId}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <p className="text-gray-900 tabular-nums">
                        {m.mobile || "—"}
                      </p>
                      <p className="text-xs text-slate-500 break-all">
                        {m.email || "—"}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-gray-900">
                        {m.membershipType || "Member"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {m.numberOfShares ?? 0} shares • Total{" "}
                        {formatCurrency(m.totalContribution)}
                      </p>
                      {m.branch && (
                        <p className="text-xs font-medium text-blue-900 mt-0.5">
                          Branch: {m.branch}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        Joined {formatDate(m.joiningDate)}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-gray-900 tabular-nums">
                        {formatCurrency(m.paidAmount)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {m.paymentDetails?.method || "—"}
                        {m.paymentDetails?.utrNumber
                          ? ` • ${m.paymentDetails.utrNumber}`
                          : ""}
                      </p>
                      {m.paymentDetails?.paidAt && (
                        <p className="text-[11px] text-slate-400">
                          {formatDate(m.paymentDetails.paidAt)}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top space-y-1.5">
                      <div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            STATUS_BADGES[m.status] || STATUS_BADGES.inactive
                          }`}
                        >
                          {m.status}
                        </span>
                      </div>
                      <div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            EMAIL_BADGES[m.credentialsEmailStatus] ||
                            EMAIL_BADGES.pending
                          }`}
                        >
                          Email: {m.credentialsEmailStatus || "pending"}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {m.syncState === "synced" && m.cbsCustomer ? (
                        <div className="space-y-1">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${SYNC_BADGES.synced}`}
                          >
                            Synced • {m.cbsCustomer.customerCode}
                          </span>
                          <div>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                                KYC_BADGES[m.cbsCustomer.kycStatus] ||
                                KYC_BADGES.pending
                              }`}
                            >
                              KYC: {m.cbsCustomer.kycStatus}
                            </span>
                          </div>
                        </div>
                      ) : m.syncState === "pending_sync" ? (
                        <div className="space-y-1">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${SYNC_BADGES.pending_sync}`}
                          >
                            Pending Sync
                          </span>
                          {m.syncErrorReason && (
                            <p className="text-[11px] text-red-600 max-w-48">
                              {m.syncErrorReason}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${SYNC_BADGES.ineligible}`}
                        >
                          Ineligible
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => onViewMember(m)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
                      >
                        <Eye size={13} />
                        View
                      </button>

                      {canSync && m.syncState !== "synced" && m.eligibleForSync && (
                        <button
                          type="button"
                          disabled={isSyncingThis}
                          onClick={() => onSyncSingle(m)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          <RefreshCw
                            size={12}
                            className={isSyncingThis ? "animate-spin" : ""}
                          />
                          {isSyncingThis ? "Syncing..." : "Sync"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3.5">
        <p className="text-xs sm:text-sm text-slate-500">
          Showing{" "}
          <span className="font-medium text-slate-700 tabular-nums">
            {members.length}
          </span>{" "}
          of{" "}
          <span className="font-medium text-slate-700 tabular-nums">
            {pagination.total ?? 0}
          </span>{" "}
          members • Page{" "}
          <span className="font-medium text-slate-700 tabular-nums">
            {pagination.page ?? 1}
          </span>{" "}
          of{" "}
          <span className="font-medium text-slate-700 tabular-nums">
            {pagination.totalPages ?? 1}
          </span>
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={loading || page >= (pagination.totalPages || 1)}
            onClick={() => onPageChange(page + 1)}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
