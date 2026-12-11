import { Eye, Pencil, UserX } from "lucide-react";

const STATUS_BADGE = {
  pending_approval: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  active: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  inactive: {
    pill: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  },
  dormant: {
    pill: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-500",
  },
  frozen: {
    pill: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  deceased: {
    pill: "bg-purple-50 text-purple-700 border-purple-200",
    dot: "bg-purple-500",
  },
  closed: {
    pill: "bg-zinc-100 text-zinc-700 border-zinc-200",
    dot: "bg-zinc-500",
  },
};

const KYC_BADGE = {
  verified: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  rejected: {
    pill: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  pending: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
};

const RISK_BADGE = {
  low: "border-slate-200 bg-white text-slate-600",
  medium: "border-amber-200 bg-amber-50/70 text-amber-800",
  high: "border-red-200 bg-red-50/70 text-red-700",
};

export default function CustomerTable({
  customers,
  onView,
  onEdit,
  onDeactivate,
  canUpdate,
  canDeactivate,
}) {
  if (!customers.length) {
    return (
      <div className="py-14 text-center text-sm text-slate-500">
        No customers match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">CIF / Type</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Branch</th>
            <th className="px-4 py-3">KYC / Risk</th>
            <th className="px-4 py-3">Lifecycle Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {customers.map((customer) => {
            const kycStyle =
              KYC_BADGE[customer.kycStatus || "pending"] || KYC_BADGE.pending;
            const statusStyle =
              STATUS_BADGE[customer.status || "active"] || STATUS_BADGE.inactive;

            return (
              <tr
                key={customer._id}
                className="hover:bg-slate-50/80 transition-colors"
              >
                <td className="px-4 py-3.5 align-top">
                  <button
                    type="button"
                    onClick={() => onView(customer)}
                    className="font-mono text-xs font-semibold text-blue-900 hover:underline tabular-nums"
                  >
                    {customer.customerCode}
                  </button>
                  <p className="mt-0.5 text-xs text-slate-500 capitalize">
                    {(customer.customerType || "individual").replace("_", " ")}
                  </p>
                  {customer.membershipStatus === "active" ? (
                    <span className="mt-1 inline-flex items-center rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-800">
                      Member{customer.membershipId ? ` • ${customer.membershipId}` : ""}
                    </span>
                  ) : (
                    <span className="mt-1 inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                      Non-member
                    </span>
                  )}
                </td>

                <td className="px-4 py-3.5 align-top">
                  <button
                    type="button"
                    onClick={() => onView(customer)}
                    className="font-medium text-gray-900 hover:text-blue-900 text-left transition-colors"
                  >
                    {customer.fullName}
                  </button>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                    {customer.phone}
                    {customer.panMasked ? ` • PAN ${customer.panMasked}` : ""}
                  </p>
                </td>

                <td className="px-4 py-3.5 align-top text-xs">
                  {customer.homeBranch?.branchCode ? (
                    <div>
                      <p className="font-mono font-semibold text-slate-800">
                        {customer.homeBranch.branchCode}
                      </p>
                      <p className="text-slate-500">
                        {customer.homeBranch.branchName}
                      </p>
                    </div>
                  ) : (
                    <span className="text-slate-400">Unassigned</span>
                  )}
                </td>

                <td className="px-4 py-3.5 align-top">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${kycStyle.pill}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${kycStyle.dot}`} />
                      {customer.kycStatus || "pending"}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                        RISK_BADGE[customer.riskCategory || "low"] || RISK_BADGE.low
                      }`}
                    >
                      {customer.riskCategory || "low"} risk
                    </span>
                  </div>
                </td>

                <td className="px-4 py-3.5 align-top">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyle.pill}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                    {(customer.status || "active").replace("_", " ")}
                  </span>
                </td>

                <td className="px-4 py-3.5 align-top">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView(customer)}
                      title="View 360° customer profile"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-blue-800 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                    >
                      <Eye size={15} />
                    </button>

                    {canUpdate && (
                      <button
                        type="button"
                        onClick={() => onEdit(customer)}
                        title="Edit customer"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <Pencil size={15} />
                      </button>
                    )}

                    {canDeactivate &&
                      ["active", "pending_approval", "dormant"].includes(
                        customer.status
                      ) && (
                        <button
                          type="button"
                          onClick={() => onDeactivate(customer)}
                          title="Deactivate customer"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                        >
                          <UserX size={15} />
                        </button>
                      )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
