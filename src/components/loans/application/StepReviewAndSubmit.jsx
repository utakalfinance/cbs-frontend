import { CheckCircle2 } from "lucide-react";
import { SectionCard } from "./LoanFormShared";
import {
  countValidDocuments,
  formatINR,
  INSTALLMENT_LABEL_BY_FREQ,
} from "./loanApplicationUtils";

export default function StepReviewAndSubmit({
  form,
  loanType,
  leadCustomerObj,
  prefillData,
  uniqueGroupMemberIds,
  groupMemberObjects,
  preview,
  foirSummary,
  employment,
  collateral,
  guarantor,
  documents,
}) {
  return (
    <SectionCard
      icon={CheckCircle2}
      title="Review & Submit Loan Application"
      subtitle="Verify borrower, group members, terms, installment preview, and attachments before submission."
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div>
            <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
              Loan Type &amp; Frequency
            </p>
            <p className="mt-0.5 text-sm font-semibold text-gray-900 capitalize">
              {loanType} Loan •{" "}
              {form.repaymentFrequency === "fortnightly"
                ? "15 Days"
                : form.repaymentFrequency}
            </p>
          </div>
          <div>
            <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
              {loanType === "group" ? "Lead Borrower" : "Applicant"}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-gray-900">
              {leadCustomerObj?.fullName ||
                prefillData?.customer?.fullName ||
                "—"}{" "}
              {(leadCustomerObj?.customerCode ||
                prefillData?.customer?.customerCode) && (
                <span className="font-mono text-xs text-slate-500">
                  (
                  {leadCustomerObj?.customerCode ||
                    prefillData?.customer?.customerCode}
                  )
                </span>
              )}
            </p>
          </div>
          {loanType === "group" && (
            <div className="sm:col-span-2 pt-2 border-t border-slate-200/80">
              <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
                Group Members ({uniqueGroupMemberIds.length})
                {form.groupName ? ` • ${form.groupName}` : ""}
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {leadCustomerObj && (
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-900">
                    1. {leadCustomerObj.fullName} (Lead)
                  </span>
                )}
                {groupMemberObjects.map((m, idx) => (
                  <span
                    key={m._id}
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-gray-800"
                  >
                    {idx + 2}. {m.fullName} ({m.customerCode})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5">
          <div>
            <p className="text-slate-500">Principal Amount</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-gray-900 tabular-nums">
              {formatINR(form.principalAmount)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Interest Rate</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-gray-900 tabular-nums">
              {form.interestRate}% p.a.
            </p>
          </div>
          <div>
            <p className="text-slate-500">Installments</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-gray-900 tabular-nums">
              {form.installmentsCount}
            </p>
          </div>
          <div>
            <p className="text-slate-500">
              {INSTALLMENT_LABEL_BY_FREQ[form.repaymentFrequency] ||
                "Installment"}
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-blue-900 tabular-nums">
              {preview ? formatINR(preview.emi) : "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Processing Fee</p>
            <p className="mt-0.5 font-mono font-semibold text-gray-900 tabular-nums">
              {preview ? formatINR(preview.processingFee) : "—"} (
              {form.processingFeePercent || 0}%)
            </p>
          </div>
          <div>
            <p className="text-slate-500">Net Disbursal</p>
            <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums">
              {preview ? formatINR(preview.netDisbursal) : "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Total Interest</p>
            <p className="mt-0.5 font-mono font-semibold text-gray-900 tabular-nums">
              {preview ? formatINR(preview.totalInterest) : "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">FOIR</p>
            <p
              className={`mt-0.5 font-mono font-semibold tabular-nums ${
                foirSummary?.eligible ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {foirSummary ? `${foirSummary.ratioPercent.toFixed(1)}%` : "—"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <div>
            <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
              Employment &amp; Income
            </p>
            <p className="mt-0.5 text-gray-900 capitalize">
              {employment.employmentType.replace("_", " ")}
              {employment.designationOrNature
                ? ` • ${employment.designationOrNature}`
                : ""}
            </p>
            <p className="text-slate-500 mt-0.5">
              Monthly Income: {formatINR(form.monthlyIncome)} • Obligations:{" "}
              {formatINR(form.existingMonthlyObligations || 0)}
            </p>
          </div>

          <div>
            <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
              Security, Guarantor &amp; Docs
            </p>
            <p className="mt-0.5 text-gray-900">
              {form.purpose || "No purpose entered"}
              {collateral.assetDescription
                ? ` • ${collateral.assetDescription}`
                : ""}
            </p>
            <p className="text-slate-500 mt-0.5">
              Guarantor:{" "}
              {guarantor.hasGuarantor
                ? `${guarantor.fullName} (${guarantor.relationship})`
                : "None"}{" "}
              • Docs: {countValidDocuments(documents)}
            </p>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
