import {
  CheckCircle,
  Clock,
  RefreshCw,
  Search,
  ShieldAlert,
  Wallet,
  X,
} from "lucide-react";

export default function AccountsSummaryAndFilters({
  summary,
  status,
  accountType,
  search,
  hasActiveFilters,
  onSelectAll,
  onToggleStatus,
  onSearchChange,
  onAccountTypeChange,
  onStatusChange,
  onClearFilters,
  onRefresh,
  children,
}) {
  const summaryCards = [
    {
      key: "all",
      label: "Total Accounts",
      value: summary.total ?? 0,
      hint: `${summary.closed ?? 0} closed`,
      icon: Wallet,
      iconClass: "bg-blue-50 text-blue-900",
      active: !status && !accountType,
      onClick: onSelectAll,
    },
    {
      key: "pending",
      label: "Pending Approvals",
      value: summary.pending ?? 0,
      hint: "Awaiting checker activation",
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: status === "pending",
      onClick: () => onToggleStatus("pending"),
    },
    {
      key: "active",
      label: "Active Accounts",
      value: summary.active ?? 0,
      hint: "Operational accounts",
      icon: CheckCircle,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: status === "active",
      onClick: () => onToggleStatus("active"),
    },
    {
      key: "frozen_dormant",
      label: "Frozen / Dormant",
      value:
        (summary.frozen ?? 0) +
        (summary.dormant ?? 0) +
        (summary.inactive ?? 0),
      hint: `${summary.frozen ?? 0} frozen • ${(summary.dormant ?? 0) + (summary.inactive ?? 0)} dormant/inactive`,
      icon: ShieldAlert,
      iconClass: "bg-red-50 text-red-700",
      active: status === "frozen",
      onClick: () => onToggleStatus("frozen"),
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(
          ({
            key,
            label,
            value,
            hint,
            icon: Icon,
            iconClass,
            active,
            onClick,
          }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              className={`text-left rounded-xl border bg-white p-5 shadow-2xs transition ${
                active
                  ? "border-blue-900/60 ring-1 ring-blue-900/15"
                  : "border-slate-200/90 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconClass}`}
                >
                  <Icon size={17} />
                </div>
              </div>

              <p className="mt-2.5 text-2xl font-bold tabular-nums text-gray-900">
                {value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{hint}</p>
            </button>
          )
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col lg:flex-row gap-3 border-b border-slate-200/80 bg-slate-50/40 p-4">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search account number, customer name, or code..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={accountType}
            onChange={(e) => onAccountTypeChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Account Types</option>
            <option value="savings">Savings</option>
            <option value="current">Current</option>
            <option value="fixed_deposit">Fixed Deposit</option>
            <option value="recurring_deposit">Recurring Deposit</option>
          </select>

          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive (12m+)</option>
            <option value="dormant">Dormant (24m+)</option>
            <option value="frozen">Frozen</option>
            <option value="rejected">Rejected</option>
            <option value="closed">Closed</option>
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
            onClick={onRefresh}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {children}
      </div>
    </>
  );
}
