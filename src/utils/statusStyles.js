export const TRANSACTION_STATUS_STYLES = {
  pending: "bg-yellow-100 text-yellow-800",
  verified: "bg-blue-100 text-blue-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  reversed: "bg-gray-200 text-gray-700",
  bounced: "bg-rose-100 text-rose-800",
  cancelled: "bg-slate-100 text-slate-700",
  failed: "bg-rose-100 text-rose-800",
};

export const TERM_DEPOSIT_STATUS_STYLES = {
  active: "bg-green-100 text-green-700",
  matured: "bg-blue-100 text-blue-700",
  premature_closed: "bg-amber-100 text-amber-800",
  renewed: "bg-gray-200 text-gray-700",
};

export const BRANCH_STATUS_STYLES = {
  active: "bg-green-100 text-green-700",
  inactive: "bg-amber-100 text-amber-800",
  closed: "bg-red-100 text-red-700",
};

export const EMPLOYEE_STATUS_STYLES = {
  active: "bg-green-100 text-green-700",
  on_leave: "bg-yellow-100 text-yellow-800",
  suspended: "bg-amber-100 text-amber-800",
  inactive: "bg-gray-200 text-gray-700",
};

export const DOT_STATUS_STYLES = {
  pending: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  applied: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  active: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  disbursed: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  approved: {
    pill: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
  },
  inactive: {
    pill: "bg-yellow-50 text-yellow-800 border-yellow-200",
    dot: "bg-yellow-500",
  },
  dormant: {
    pill: "bg-orange-50 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
  },
  frozen: {
    pill: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
  },
  rejected: {
    pill: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  closed: {
    pill: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  },
};
