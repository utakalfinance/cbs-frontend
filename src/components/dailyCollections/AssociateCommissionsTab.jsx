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
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {["accrued", "paid"].map((st) => {
          const row = commSummary.find((s) => s._id === st) || {
            count: 0,
            commissionPaise: 0,
            collectedPaise: 0,
          };
          return (
            <div key={st} className="rounded-xl border bg-white p-4">
              <p className="text-xs font-medium text-gray-500 capitalize">
                {st} Commissions ({row.count})
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900">
                {formatINR((row.commissionPaise || 0) / 100)}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                On {formatINR((row.collectedPaise || 0) / 100)} collected
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <select
          value={commStatusFilter}
          onChange={(e) => onCommStatusFilterChange(e.target.value)}
          className="rounded-lg border bg-white px-3 py-2 text-sm"
        >
          <option value="">All Commission Statuses</option>
          <option value="accrued">Accrued (Unpaid)</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading commissions...
          </div>
        ) : commissions.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No associate commissions recorded yet.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">Commission #</th>
                <th className="px-4 py-3">Associate</th>
                <th className="px-4 py-3">Customer / Source</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Collected</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Commission</th>
                <th className="px-4 py-3">Status</th>
                {canPayCommissions && <th className="px-4 py-3">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {commissions.map((c) => (
                <tr key={c._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {c.commissionNumber}
                    <p className="text-[11px] text-gray-500">{c.batchNumber}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.associateName}</p>
                    <p className="text-xs text-gray-500">{c.associateMemberId}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium">{c.customer?.fullName || "-"}</p>
                    <p className="font-mono text-gray-500">{c.sourceRef}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {entryTypeLabels[c.entryType] || c.entryType}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatINR((c.collectedAmountPaise || 0) / 100)}
                  </td>
                  <td className="px-4 py-3 text-right">{c.commissionPercent}%</td>
                  <td className="px-4 py-3 text-right font-semibold text-blue-900">
                    {formatINR((c.commissionPaise || 0) / 100)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                        c.status === "paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  {canPayCommissions && (
                    <td className="px-4 py-3">
                      {c.status === "accrued" ? (
                        <button
                          type="button"
                          onClick={() => onPayCommission(c._id)}
                          className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                        >
                          Pay Cash
                        </button>
                      ) : (
                        <span className="text-xs text-gray-500">
                          {c.payoutReference || "Settled"}
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
