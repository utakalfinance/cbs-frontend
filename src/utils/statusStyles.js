export const STATUS_TONES = {
  success: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-600",
  },
  warning: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  danger: {
    pill: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-600",
  },
  info: {
    pill: "bg-blue-50 text-blue-800 border-blue-200",
    dot: "bg-blue-600",
  },
  neutral: {
    pill: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  },
};

const STATUS_KEY_MAP = {
  active: "success",
  approved: "success",
  posted: "success",
  verified: "success",
  cleared: "success",
  paid: "success",
  success: "success",
  synced: "success",
  sent: "success",
  disbursed: "success",
  standard: "success",

  pending: "warning",
  pending_approval: "warning",
  pending_clearing: "warning",
  pending_sync: "warning",
  applied: "warning",
  on_leave: "warning",
  dormant: "warning",
  inactive: "warning",
  premature_closed: "warning",
  failure: "warning",
  sma_0: "warning",
  sma_1: "warning",
  medium: "warning",

  rejected: "danger",
  bounced: "danger",
  failed: "danger",
  denied: "danger",
  suspended: "danger",
  frozen: "danger",
  sma_2: "danger",
  npa: "danger",
  high: "danger",
  overdue: "danger",
  missed: "danger",

  matured: "info",
  deceased: "neutral",
  reversed: "neutral",
  cancelled: "neutral",
  closed: "neutral",
  renewed: "neutral",
  ineligible: "neutral",
  low: "neutral",
};

export const getStatusTone = (status) => {
  const key = String(status || "").toLowerCase().trim();
  return STATUS_TONES[STATUS_KEY_MAP[key] || "neutral"];
};

export const TRANSACTION_STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-800 border border-amber-200",
  verified: "bg-blue-50 text-blue-800 border border-blue-200",
  approved: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  rejected: "bg-red-50 text-red-700 border border-red-200",
  reversed: "bg-slate-100 text-slate-700 border border-slate-200",
  bounced: "bg-red-50 text-red-700 border border-red-200",
  cancelled: "bg-slate-100 text-slate-600 border border-slate-200",
  failed: "bg-red-50 text-red-700 border border-red-200",
};

export const TERM_DEPOSIT_STATUS_STYLES = {
  active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  matured: "bg-blue-50 text-blue-800 border border-blue-200",
  premature_closed: "bg-amber-50 text-amber-800 border border-amber-200",
  renewed: "bg-slate-100 text-slate-700 border border-slate-200",
};

export const BRANCH_STATUS_STYLES = {
  active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  inactive: "bg-amber-50 text-amber-800 border border-amber-200",
  closed: "bg-red-50 text-red-700 border border-red-200",
};

export const EMPLOYEE_STATUS_STYLES = {
  active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  on_leave: "bg-amber-50 text-amber-800 border border-amber-200",
  suspended: "bg-red-50 text-red-700 border border-red-200",
  inactive: "bg-slate-100 text-slate-700 border border-slate-200",
};

export const DOT_STATUS_STYLES = {
  pending: STATUS_TONES.warning,
  applied: STATUS_TONES.warning,
  active: STATUS_TONES.success,
  disbursed: STATUS_TONES.success,
  approved: STATUS_TONES.info,
  inactive: STATUS_TONES.warning,
  dormant: STATUS_TONES.warning,
  frozen: STATUS_TONES.info,
  rejected: STATUS_TONES.danger,
  closed: STATUS_TONES.neutral,
};
