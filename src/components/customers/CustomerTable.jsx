import { useMemo } from "react";
import { Eye, KeyRound, Pencil, ShieldCheck, UserX } from "lucide-react";
import SortHeader from "../common/SortHeader";
import StatusBadge from "../common/StatusBadge";
import useTableSort from "../../hooks/useTableSort";

const RISK_LABEL = {
  low: "text-slate-500",
  medium: "text-amber-700",
  high: "text-red-700 font-medium",
};

export default function CustomerTable({
  customers,
  onView,
  onOpenTab,
  onEdit,
  onDeactivate,
  canUpdate,
  canDeactivate,
  canVerifyKyc,
  canManagePortal,
}) {
  const sortAccessors = useMemo(
    () => ({
      customerCode: (c) => c.customerCode || "",
      fullName: (c) => c.fullName || "",
      branch: (c) => c.homeBranch?.branchCode || "",
      kycStatus: (c) => c.kycStatus || "pending",
      status: (c) => c.status || "active",
    }),
    []
  );

  const { sortedRows, sortBy, sortDir, onSort } = useTableSort(
    customers,
    sortAccessors
  );

  if (!customers.length) {
    return (
      <div className="py-12 text-center text-xs text-slate-500">
        No customers match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px] text-left">
        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-2.5">
              <SortHeader
                label="CIF / Membership"
                field="customerCode"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5">
              <SortHeader
                label="Customer"
                field="fullName"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5">
              <SortHeader
                label="Branch"
                field="branch"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5">
              <SortHeader
                label="KYC / Risk"
                field="kycStatus"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5">
              <SortHeader
                label="Lifecycle Status"
                field="status"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5 text-right">Actions</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {sortedRows.map((customer) => (
            <tr
              key={customer._id}
              className="hover:bg-slate-50/80 transition-colors"
            >
              <td className="px-4 py-2.5 align-top">
                <button
                  type="button"
                  onClick={() => onView(customer)}
                  className="font-mono text-xs font-semibold text-blue-900 hover:underline tabular-nums"
                >
                  {customer.customerCode}
                </button>
                <p className="mt-0.5 text-[11px] text-slate-500 capitalize">
                  {(customer.customerType || "individual").replace("_", " ")}
                  {customer.membershipStatus === "active" && (
                    <span className="text-blue-900 font-medium">
                      {" "}
                      • Member{customer.membershipId ? ` (${customer.membershipId})` : ""}
                    </span>
                  )}
                </p>
              </td>

              <td className="px-4 py-2.5 align-top">
                <button
                  type="button"
                  onClick={() => onView(customer)}
                  className="font-medium text-slate-900 hover:text-blue-900 text-left transition-colors"
                >
                  {customer.fullName}
                </button>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                  {customer.phone}
                  {customer.panMasked ? ` • PAN ${customer.panMasked}` : ""}
                </p>
              </td>

              <td className="px-4 py-2.5 align-top text-xs">
                {customer.homeBranch?.branchCode ? (
                  <div>
                    <p className="font-mono font-semibold text-slate-800">
                      {customer.homeBranch.branchCode}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {customer.homeBranch.branchName}
                    </p>
                  </div>
                ) : (
                  <span className="text-slate-400">Unassigned</span>
                )}
              </td>

              <td className="px-4 py-2.5 align-top">
                <StatusBadge status={customer.kycStatus || "pending"} />
                <p
                  className={`mt-1 text-[11px] capitalize ${
                    RISK_LABEL[customer.riskCategory || "low"] || RISK_LABEL.low
                  }`}
                >
                  {customer.riskCategory || "low"} risk
                </p>
              </td>

              <td className="px-4 py-2.5 align-top">
                <StatusBadge status={customer.status || "active"} />
                <p
                  className={`mt-1 text-[11px] ${
                    customer.portalEnabled
                      ? "text-emerald-700 font-medium"
                      : "text-slate-500"
                  }`}
                >
                  {customer.portalEnabled
                    ? "NetBanking: Active"
                    : customer.user
                      ? "NetBanking: Disabled"
                      : "NetBanking: Not Issued"}
                </p>
              </td>

              <td className="px-4 py-2.5 align-top">
                <div className="flex items-center justify-end gap-1.5">
                  {(canVerifyKyc || canUpdate) &&
                    (customer.kycStatus !== "verified" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenTab
                            ? onOpenTab(customer, "kyc")
                            : onView(customer)
                        }
                        title="Upload & verify KYC documents"
                        className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap transition-colors"
                      >
                        <ShieldCheck size={13} />
                        Verify KYC
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenTab
                            ? onOpenTab(customer, "kyc")
                            : onView(customer)
                        }
                        title="View verified KYC documents"
                        className="rounded-md border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 transition-colors"
                      >
                        <ShieldCheck size={14} />
                      </button>
                    ))}

                  {canManagePortal && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTab
                          ? onOpenTab(customer, "portal")
                          : onView(customer)
                      }
                      title="Manage NetBanking credentials & portal access"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-900 whitespace-nowrap transition-colors"
                    >
                      <KeyRound size={13} />
                      NetBanking
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onView(customer)}
                    title="View CIF summary & accounts"
                    className="rounded-md border border-slate-200 bg-white p-1.5 text-blue-900 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                  >
                    <Eye size={14} />
                  </button>

                  {canUpdate && (
                    <button
                      type="button"
                      onClick={() => onEdit(customer)}
                      title="Edit customer"
                      className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                    >
                      <Pencil size={14} />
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
                        className="rounded-md border border-slate-200 bg-white p-1.5 text-red-700 hover:bg-red-50 hover:border-red-200 transition-colors"
                      >
                        <UserX size={14} />
                      </button>
                    )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
