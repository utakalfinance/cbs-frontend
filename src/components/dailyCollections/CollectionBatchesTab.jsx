import { Eye, Search } from "lucide-react";
import { batchStatusStyles, formatDate, formatINR } from "./dailyCollectionsUtils";

export default function CollectionBatchesTab({
  batches,
  batchSummary,
  loading,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  page,
  onPageChange,
  pagination,
  canApprove,
  onOpenBatchDetails,
}) {
  const pendingStat = batchSummary.find((s) => s._id === "pending_approval") || {
    count: 0,
    amountPaise: 0,
  };
  const approvedStat = batchSummary.find((s) => s._id === "approved") || {
    count: 0,
    amountPaise: 0,
    commissionPaise: 0,
  };

  return (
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
          <p className="text-xs font-medium text-gray-500">Approved &amp; Posted</p>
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
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search batch #, associate name, or member ID..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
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
                      onClick={() => onOpenBatchDetails(b)}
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
              onClick={() => onPageChange(page - 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => onPageChange(page + 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </>
  );
}
