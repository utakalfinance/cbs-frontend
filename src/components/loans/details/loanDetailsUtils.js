export {
  formatINR,
  formatNumericDate as formatDate,
} from "../../../utils/formatters";

export const LOAN_STATUS_STYLE = {
  applied: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-blue-50 text-blue-700 border-blue-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  disbursed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
};

export const EMI_STATUS_STYLE = {
  paid: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  overdue: {
    pill: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  pending: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
};

export const ASSET_CLASS_STYLE = {
  standard: {
    label: "Standard",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  sma_0: {
    label: "SMA-0",
    cls: "border-amber-200 bg-amber-50 text-amber-800",
  },
  sma_1: {
    label: "SMA-1",
    cls: "border-orange-200 bg-orange-50 text-orange-800",
  },
  sma_2: {
    label: "SMA-2",
    cls: "border-rose-200 bg-rose-50 text-rose-800",
  },
  npa: {
    label: "NPA",
    cls: "border-red-300 bg-red-100 text-red-800 font-semibold",
  },
};

export const getInstallmentFrequencyLabel = (freq) => {
  if (freq === "daily") return "Daily Installment";
  if (freq === "weekly") return "Weekly Installment";
  if (freq === "fortnightly") return "15-Day Installment";
  return "Monthly EMI";
};

export const getInstallmentFrequencyShortLabel = (freq) => {
  if (freq === "daily") return "Daily";
  if (freq === "weekly") return "Weekly";
  if (freq === "fortnightly") return "15 Days";
  return "Monthly";
};
