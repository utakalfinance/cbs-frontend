import { useMemo, useState } from "react";
import { Eye, RefreshCw, Search, X } from "lucide-react";
import Pagination from "../common/Pagination";
import SortHeader from "../common/SortHeader";
import StatusBadge from "../common/StatusBadge";
import useTableSort from "../../hooks/useTableSort";
import { formatCurrency, formatDate } from "./membersUtils";

export default function MembersTable({
  members,
  pagination,
  loading,
  canSync,
  syncingMemberId,
  syncingBulk,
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
  onSyncSelected,
}) {
  const [selectedIds, setSelectedIds] = useState([]);

  const sortAccessors = useMemo(
    () => ({
      name: (m) => m.name || "",
      paidAmount: (m) => Number(m.paidAmount || 0),
      status: (m) => m.status || "",
      syncState: (m) => m.syncState || "",
    }),
    []
  );

  const { sortedRows, sortBy, sortDir, onSort } = useTableSort(
    members,
    sortAccessors
  );

  const eligibleForBulk = members.filter(
    (m) => canSync && m.syncState !== "synced" && m.eligibleForSync
  );
  const allEligibleSelected =
    eligibleForBulk.length > 0 &&
    eligibleForBulk.every((m) => selectedIds.includes(String(m._id || m.memberId)));

  const toggleAll = () => {
    if (allEligibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(eligibleForBulk.map((m) => String(m._id || m.memberId)));
    }
  };

  const toggleRow = (key) => {
    setSelectedIds((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const handleBulkSyncClick = async () => {
    const picked = members.filter((m) =>
      selectedIds.includes(String(m._id || m.memberId))
    );
    if (!picked.length) return;
    await onSyncSelected?.(picked);
    setSelectedIds([]);
  };

  return (
    <div className="space-y-3">
      {canSync && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs">
          <span className="font-medium text-blue-900">
            {selectedIds.length} eligible member(s) selected for CBS sync
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={syncingBulk}
              onClick={handleBulkSyncClick}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <RefreshCw size={12} className={syncingBulk ? "animate-spin" : ""} />
              {syncingBulk ? "Syncing Selected..." : "Sync Selected"}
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
        <div className="flex flex-wrap gap-2.5 p-3.5 border-b border-slate-200 bg-slate-50/70">
          <div className="relative flex-1 min-w-56">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={searchInput}
              onChange={(e) => onSearchInputChange(e.target.value)}
              placeholder="Search member ID, name, phone, email, UTR, PAN..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={syncStatus}
            onChange={(e) => onSyncStatusChange(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none transition focus:border-blue-900"
          >
            <option value="">All CBS Sync</option>
            <option value="synced">Synced to CBS</option>
            <option value="pending_sync">Pending Sync</option>
            <option value="ineligible">Ineligible</option>
          </select>

          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none transition focus:border-blue-900"
          >
            <option value="">All Website Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            value={credentialsEmailStatus}
            onChange={(e) => onCredentialsEmailStatusChange(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none transition focus:border-blue-900"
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
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <X size={13} />
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Loading website members...
          </div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No website members found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-[13px]">
              <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  {canSync && (
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Select all pending sync members"
                        checked={allEligibleSelected}
                        disabled={eligibleForBulk.length === 0}
                        onChange={toggleAll}
                        className="rounded border-slate-300"
                      />
                    </th>
                  )}
                  <th className="px-4 py-2.5">
                    <SortHeader
                      label="Member"
                      field="name"
                      sortBy={sortBy}
                      sortDir={sortDir}
                      onSort={onSort}
                    />
                  </th>
                  <th className="px-4 py-2.5">Contact</th>
                  <th className="px-4 py-2.5">Membership</th>
                  <th className="px-4 py-2.5 text-right">
                    <SortHeader
                      label="Payment"
                      field="paidAmount"
                      sortBy={sortBy}
                      sortDir={sortDir}
                      onSort={onSort}
                      align="right"
                    />
                  </th>
                  <th className="px-4 py-2.5">
                    <SortHeader
                      label="Website / Email"
                      field="status"
                      sortBy={sortBy}
                      sortDir={sortDir}
                      onSort={onSort}
                    />
                  </th>
                  <th className="px-4 py-2.5">
                    <SortHeader
                      label="CBS Sync & KYC"
                      field="syncState"
                      sortBy={sortBy}
                      sortDir={sortDir}
                      onSort={onSort}
                    />
                  </th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {sortedRows.map((m) => {
                  const rowKey = String(m._id || m.memberId);
                  const isSyncingThis =
                    syncingMemberId === String(m._id) ||
                    syncingMemberId === String(m.memberId);
                  const rowEligible =
                    canSync && m.syncState !== "synced" && m.eligibleForSync;

                  return (
                    <tr
                      key={rowKey}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {canSync && (
                        <td className="px-4 py-2.5 align-top">
                          <input
                            type="checkbox"
                            aria-label={`Select ${m.name || rowKey}`}
                            disabled={!rowEligible}
                            checked={selectedIds.includes(rowKey)}
                            onChange={() => toggleRow(rowKey)}
                            className="mt-1 rounded border-slate-300 disabled:opacity-35"
                          />
                        </td>
                      )}
                      <td className="px-4 py-2.5 align-top">
                        <p className="font-medium text-slate-900">
                          {m.name || "Unnamed Member"}
                        </p>
                        <p className="font-mono text-xs text-blue-900 mt-0.5">
                          {m.memberId || "No Member ID"}
                        </p>
                      </td>

                      <td className="px-4 py-2.5 align-top">
                        <p className="font-mono text-xs text-slate-900 tabular-nums">
                          {m.mobile || "—"}
                        </p>
                        <p className="text-[11px] text-slate-500 break-all">
                          {m.email || "—"}
                        </p>
                      </td>

                      <td className="px-4 py-2.5 align-top">
                        <p className="font-medium text-slate-900">
                          {m.membershipType || "Member"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {m.numberOfShares ?? 0} shares •{" "}
                          {formatCurrency(m.totalContribution)}
                        </p>
                        {m.branch && (
                          <p className="text-[11px] text-slate-500">
                            Branch: {m.branch}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-2.5 align-top text-right">
                        <p className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(m.paidAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500">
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

                      <td className="px-4 py-2.5 align-top space-y-1">
                        <StatusBadge status={m.status || "inactive"} />
                        <p className="text-[11px] text-slate-500 capitalize">
                          Email: {m.credentialsEmailStatus || "pending"}
                        </p>
                      </td>

                      <td className="px-4 py-2.5 align-top">
                        {m.syncState === "synced" && m.cbsCustomer ? (
                          <div className="space-y-1">
                            <StatusBadge
                              status="synced"
                              label={`Synced • ${m.cbsCustomer.customerCode}`}
                            />
                            <p className="text-[11px] text-slate-600 capitalize">
                              KYC: {m.cbsCustomer.kycStatus}
                            </p>
                          </div>
                        ) : m.syncState === "pending_sync" ? (
                          <div className="space-y-1">
                            <StatusBadge
                              status="pending_sync"
                              label="Pending Sync"
                            />
                            {m.syncErrorReason && (
                              <p className="text-[11px] text-red-700 max-w-44">
                                {m.syncErrorReason}
                              </p>
                            )}
                          </div>
                        ) : (
                          <StatusBadge status="ineligible" label="Ineligible" />
                        )}
                      </td>

                      <td className="px-4 py-2.5 align-top text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => onViewMember(m)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye size={13} />
                          View
                        </button>

                        {rowEligible && (
                          <button
                            type="button"
                            disabled={isSyncingThis}
                            onClick={() => onSyncSingle(m)}
                            className="inline-flex items-center gap-1 rounded-md bg-blue-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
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

        <Pagination
          embedded
          page={pagination.page ?? page}
          totalPages={pagination.totalPages ?? 1}
          total={pagination.total ?? 0}
          label="members"
          disabled={loading}
          onPageChange={onPageChange}
        />
      </div>
    </div>
  );
}
