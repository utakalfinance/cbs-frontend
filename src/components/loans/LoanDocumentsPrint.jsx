import { Printer, X } from "lucide-react";
import BrandMark from "../common/BrandMark";
import {
  formatINR,
  formatNumericDate as formatDate,
} from "../../utils/formatters";

export function LoanKfsView({ loan, onClose }) {
  if (!loan) return null;
  const feeRupees = (loan.processingFeePaise || 0) / 100;
  const netDisbursal = Math.max(0, (loan.principalAmount || 0) - feeRupees);
  const totalInterest = (loan.totalInterestPaise || 0) / 100;
  const totalPayable = (loan.totalPayablePaise || 0) / 100;
  const foreclosurePct =
    loan.foreclosureChargePercent ??
    loan.loanProduct?.foreclosureChargePercent ??
    2.0;
  const freqLabel =
    loan.repaymentFrequency === "daily"
      ? "Daily"
      : loan.repaymentFrequency === "weekly"
        ? "Weekly"
        : loan.repaymentFrequency === "fortnightly"
          ? "15 Days"
          : "Monthly";
  const countLabel = loan.installmentsCount || loan.tenureMonths;

  return (
    <div
      id="printable-loan-kfs"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-3">
          <BrandMark className="h-10 w-10 rounded-lg" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-900">
              Utkal Finance • Core Banking System
            </p>
            <h3 className="text-base font-bold text-gray-900">
              Key Fact Statement (KFS) &amp; Sanction Summary
            </h3>
            <p className="font-mono text-xs text-slate-500">
              Loan #{loan.loanNumber} • Generated{" "}
              {formatDate(loan.disbursedAt || loan.approvedAt || loan.createdAt)}
            </p>
          </div>
        </div>

        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
          >
            <Printer size={14} /> Print KFS
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close KFS"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="text-slate-500">Borrower Name</span>
          <p className="font-semibold text-gray-900">
            {loan.customer?.fullName || "-"}
          </p>
        </div>
        <div>
          <span className="text-slate-500">CIF Code</span>
          <p className="font-mono font-medium text-gray-900">
            {loan.customer?.customerCode || "-"}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Loan Scheme</span>
          <p className="font-medium text-gray-900 capitalize">
            {loan.loanProduct?.productName ||
              `${loan.loanType || "personal"} Loan (${freqLabel})`}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Sanctioned Principal</span>
          <p className="font-mono font-semibold text-gray-900 tabular-nums">
            {formatINR(loan.principalAmount)}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Interest Rate (Reducing)</span>
          <p className="font-mono font-semibold text-gray-900 tabular-nums">
            {loan.interestRate}% p.a. ({countLabel} {freqLabel.toLowerCase()} installments)
          </p>
        </div>
        <div>
          <span className="text-slate-500">{freqLabel} Installment</span>
          <p className="font-mono font-semibold text-blue-900 tabular-nums">
            {formatINR(loan.emiAmount)}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Processing Fee</span>
          <p className="font-mono font-medium text-gray-900 tabular-nums">
            {formatINR(feeRupees)}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Net Disbursable Amount</span>
          <p className="font-mono font-semibold text-emerald-700 tabular-nums">
            {formatINR(netDisbursal)}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Total Interest / Total Payable</span>
          <p className="font-mono font-medium text-gray-900 tabular-nums">
            {formatINR(totalInterest)} / {formatINR(totalPayable)}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Penal Interest (Overdue)</span>
          <p className="font-mono text-gray-800">
            {loan.latePenaltyRatePerMonth ?? 2}% per month
          </p>
        </div>
        <div>
          <span className="text-slate-500">Foreclosure Charge</span>
          <p className="font-mono text-gray-800">{foreclosurePct}% of POS</p>
        </div>
        <div>
          <span className="text-slate-500">Servicing Branch</span>
          <p className="text-gray-800">
            {loan.branch?.branchCode
              ? `${loan.branch.branchCode} - ${loan.branch.branchName}`
              : "Head Office"}
          </p>
        </div>
      </div>

      {loan.collateralDetails && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <strong>Pledged Security:</strong> {loan.collateralDetails}
        </div>
      )}

      <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
        This Key Fact Statement summarizes key credit terms per RBI disclosure
        guidelines. Prepayment and early foreclosure terms apply as disclosed above.
      </p>
    </div>
  );
}

export function LoanNocView({ loan, onClose }) {
  if (!loan || loan.status !== "closed") return null;

  return (
    <div
      id="printable-loan-noc"
      className="rounded-xl border border-emerald-200 bg-white p-5 shadow-2xs space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-3">
          <BrandMark className="h-10 w-10 rounded-lg" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Utkal Finance • Loan Closure Certificate
            </p>
            <h3 className="text-base font-bold text-gray-900">
              No Objection &amp; No Dues Certificate (NOC)
            </h3>
            <p className="font-mono text-xs text-slate-500">
              Ref: NOC-{loan.loanNumber} • Closed on {formatDate(loan.closedAt)}
            </p>
          </div>
        </div>

        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
          >
            <Printer size={14} /> Print NOC
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close NOC"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <p className="text-xs sm:text-sm leading-relaxed text-gray-700">
        This is to certify that Loan Account{" "}
        <strong className="font-mono text-gray-900">{loan.loanNumber}</strong>{" "}
        sanctioned to{" "}
        <strong className="text-gray-900">
          {loan.customer?.fullName || "Borrower"}
        </strong>{" "}
        (CIF:{" "}
        <span className="font-mono">{loan.customer?.customerCode || "-"}</span>)
        for a principal sum of{" "}
        <strong className="font-mono tabular-nums">
          {formatINR(loan.principalAmount)}
        </strong>{" "}
        has been settled in full via{" "}
        <strong>
          {loan.closureType === "foreclosure"
            ? "Early Foreclosure Settlement"
            : "Scheduled Loan Completion"}
        </strong>
        .
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
        <div>
          <span className="text-slate-500">Total Amount Repaid</span>
          <p className="font-mono font-semibold text-gray-900 tabular-nums">
            {formatINR((loan.totalRepaidPaise || 0) / 100)}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Outstanding Balance</span>
          <p className="font-mono font-semibold text-emerald-700 tabular-nums">
            {formatINR(0)}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Closure Authorized By</span>
          <p className="font-medium text-gray-900">
            {loan.closedBy?.name || "Authorized Officer"}
          </p>
        </div>
      </div>

      {loan.collateralDetails && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-xs text-emerald-900">
          <strong>Security / Lien Release:</strong> Utkal Finance relinquishes
          its charge/lien over{" "}
          <span className="font-medium">{loan.collateralDetails}</span> upon
          this settlement.
        </div>
      )}

      <div className="flex items-end justify-between border-t border-slate-100 pt-4 text-[11px] text-slate-500">
        <span>
          Branch:{" "}
          {loan.branch?.branchCode
            ? `${loan.branch.branchCode} - ${loan.branch.branchName}`
            : "Head Office"}
        </span>
        <span className="font-semibold text-gray-700">
          Authorized Signatory • Utkal Finance
        </span>
      </div>
    </div>
  );
}
