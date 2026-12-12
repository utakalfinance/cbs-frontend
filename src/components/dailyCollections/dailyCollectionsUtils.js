export {
  formatDateTime as formatDate,
  formatINR,
} from "../../utils/formatters";

export const batchStatusStyles = {
  pending_approval: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-700",
  cancelled: "bg-slate-100 text-slate-600",
};

export const entryTypeLabels = {
  savings_deposit: "Savings Deposit",
  rd_installment: "RD Installment",
  loan_emi: "Loan EMI",
};
