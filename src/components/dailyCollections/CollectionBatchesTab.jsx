import { CheckCircle2, Clock, Coins, Eye, Search } from "lucide-react";
import Pagination from "../common/Pagination";
import StatusBadge from "../common/StatusBadge";
import { formatDate, formatINR } from "./dailyCollectionsUtils";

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

  const kpiCards = [
    {
      key: "pending_approval",
      label: "Pending EOD Verification",
      value: pendingStat.count,
      hint: `${formatINR((pendingStat.amountPaise || 0) / 100)} awaiting verification`,
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: statusFilter === "pending_approval",
      onClick: () =>
        onStatusFilterChange(
          statusFilter === "pending_approval" ? "" : "pending_approval"
        ),
    },
    {
      key: "approved",
      label: "Approved & Posted",
      value: approvedStat.count,
      hint: `${formatINR((approvedStat.amountPaise || 0) / 100)} posted to ledger`,
      icon: CheckCircle2,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: statusFilter === "approved",
      onClick: () =>
        onStatusFilterChange(statusFilter === "approved" ? "" : "approved"),
    },
    {
      key: "commission",
      label: "Accrued Commission",
      value: formatINR((approvedStat.commissionPaise || 0) / 100),
      hint: "Earned from approved batches",
      icon: Coins,
      iconClass: "bg-blue-50 text-blue-900",
      active: false,
      onClick: () => onStatusFilterChange(""),
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {kpiCards.map(
          ({ key, label, value, hint, icon: Icon, iconClass, active, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              className={`rounded-lg border p-4 text-left transition-colors ${
                active
                  ? "border-blue-900 bg-white ring-1 ring-blue-900/10"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {label}
                </p>
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-md ${iconClass}`}
                >
                  <Icon size={15} />
                </div>
              </div>
              <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-slate-900">
                {value}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
            </button>
          )
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200 bg-slate-50/70 p-3.5">
          <div className="relative flex-1 min-w-56">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search batch #, associate name, or member ID..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs outline-none focus:border-blue-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-blue-900"
          >
            <option value="">All Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading daily collection batches...
          </div>
        ) : batches.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No daily collection batches found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Batch #</th>
                  <th className="px-4 py-2.5">Associate Member</th>
                  <th className="px-4 py-2.5">Date / Source</th>
                  <th className="px-4 py-2.5 text-right">Entries</th>
                  <th className="px-4 py-2.5 text-right">Total Collected</th>
                  <th className="px-4 py-2.5 text-right">Commission</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-blue-900">
                      {b.batchNumber}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">{b.associateName}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {b.associateMemberId || "Field Associate"}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      <p className="font-mono tabular-nums">
                        {formatDate(b.collectionDate)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {b.entrySource === "associate_self"
                          ? "Submitted by Associate"
                          : `Entered by ${b.submittedBy?.name || "Staff"}`}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {b.totalEntriesCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatINR((b.totalAmountPaise || 0) / 100)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-blue-900 tabular-nums">
                      {formatINR((b.totalCommissionPaise || 0) / 100)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenBatchDetails(b)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-50"
                      >
                        <Eye size={13} />
                        {b.status === "pending_approval" && canApprove
                          ? "Review / Verify"
                          : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          embedded
          page={page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          label="batches"
          disabled={loading}
          onPageChange={onPageChange}
        />
      </div>
    </>
  );
}
