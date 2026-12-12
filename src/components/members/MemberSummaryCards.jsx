import { AlertCircle, Clock, UserCheck, Users } from "lucide-react";

export default function MemberSummaryCards({
  summary,
  status,
  syncStatus,
  credentialsEmailStatus,
  onResetFilters,
  onToggleSyncStatus,
  onSelectPendingKyc,
}) {
  const summaryCards = [
    {
      key: "all",
      label: "Website Members",
      value: summary.total ?? 0,
      hint: `${summary.active ?? 0} active on website`,
      icon: Users,
      iconClass: "bg-blue-50 text-blue-900",
      active: !status && !syncStatus && !credentialsEmailStatus,
      onClick: onResetFilters,
    },
    {
      key: "synced",
      label: "Synced to CBS",
      value: summary.synced ?? 0,
      hint: `${summary.kycVerified ?? 0} KYC verified`,
      icon: UserCheck,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: syncStatus === "synced",
      onClick: () => onToggleSyncStatus("synced"),
    },
    {
      key: "pending_sync",
      label: "Pending CBS Sync",
      value: summary.pendingSync ?? 0,
      hint: "Active & ₹200+ paid",
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: syncStatus === "pending_sync",
      onClick: () => onToggleSyncStatus("pending_sync"),
    },
    {
      key: "pending_kyc",
      label: "Pending CBS KYC",
      value: summary.pendingKyc ?? 0,
      hint: `${summary.paidEligible ?? 0} total paid-eligible`,
      icon: AlertCircle,
      iconClass: "bg-indigo-50 text-indigo-700",
      active: false,
      onClick: onSelectPendingKyc,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {summaryCards.map(
        ({ key, label, value, hint, icon: Icon, iconClass, active, onClick }) => (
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
  );
}
