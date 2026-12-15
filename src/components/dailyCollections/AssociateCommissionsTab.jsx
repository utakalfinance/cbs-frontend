import { CheckCircle2, Clock } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import { entryTypeLabels, formatINR } from "./dailyCollectionsUtils";

export default function AssociateCommissionsTab({
  commissions,
  commSummary,
  commStatusFilter,
  onCommStatusFilterChange,
  loading,
  canPayCommissions,
  onPayCommission,
}) {
  const accruedRow = commSummary.find((s) => s._id === "accrued") || {
    count: 0,
    commissionPaise: 0,
    collectedPaise: 0,
  };
  const paidRow = commSummary.find((s) => s._id === "paid") || {
    count: 0,
    commissionPaise: 0,
    collectedPaise: 0,
  };

  const kpiCards = [
    {
      key: "accrued",
      label: `Accrued Commissions (${accruedRow.count})`,
      value: formatINR((accruedRow.commissionPaise || 0) / 100),
      hint: `On ${formatINR((accruedRow.collectedPaise || 0) / 100)} collected`,
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: commStatusFilter === "accrued",
      onClick: () =>
        onCommStatusFilterChange(
          commStatusFilter === "accrued" ? "" : "accrued"
        ),
    },
    {
      key: "paid",
      label: `Paid Commissions (${paidRow.count})`,
      value: formatINR((paidRow.commissionPaise || 0) / 100),
      hint: `On ${formatINR((paidRow.collectedPaise || 0) / 100)} collected`,
      icon: CheckCircle2,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: commStatusFilter === "paid",
      onClick: () =>
        onCommStatusFilterChange(commStatusFilter === "paid" ? "" : "paid"),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-xs font-medium text-slate-600">
            Commission Ledger ({commissions.length})
          </p>
          <select
            value={commStatusFilter}
            onChange={(e) => onCommStatusFilterChange(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-blue-900"
          >
            <option value="">All Commission Statuses</option>
            <option value="accrued">Accrued (Unpaid)</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading commissions...
          </div>
        ) : commissions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No associate commissions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Commission #</th>
                  <th className="px-4 py-2.5">Associate</th>
                  <th className="px-4 py-2.5">Customer / Source</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5 text-right">Collected</th>
                  <th className="px-4 py-2.5 text-right">Rate</th>
                  <th className="px-4 py-2.5 text-right">Commission</th>
                  <th className="px-4 py-2.5">Status</th>
                  {canPayCommissions && (
                    <th className="px-4 py-2.5 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {commissions.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-blue-900">
                      {c.commissionNumber}
                      <p className="text-[11px] font-normal text-slate-500">
                        {c.batchNumber}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">
                        {c.associateName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {c.associateMemberId}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <p className="font-medium text-slate-800">
                        {c.customer?.fullName || "-"}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {c.sourceRef}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-700">
                      {entryTypeLabels[c.entryType] || c.entryType}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-800">
                      {formatINR((c.collectedAmountPaise || 0) / 100)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                      {c.commissionPercent}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-blue-900">
                      {formatINR((c.commissionPaise || 0) / 100)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        status={c.status}
                        tone={c.status === "paid" ? "success" : "warning"}
                      />
                    </td>
                    {canPayCommissions && (
                      <td className="px-4 py-2.5 text-right">
                        {c.status === "accrued" ? (
                          <button
                            type="button"
                            onClick={() => onPayCommission(c._id)}
                            className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                          >
                            Pay Cash
                          </button>
                        ) : (
                          <span className="font-mono text-[11px] text-slate-500">
                            {c.payoutReference || "Settled"}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
