import { AlertCircle, Briefcase, Calculator, CheckCircle2 } from "lucide-react";
import { SectionCard } from "./LoanFormShared";
import {
  formatINR,
  INPUT_CLASS,
  INSTALLMENT_LABEL_BY_FREQ,
  LABEL_CLASS,
  TENURE_INPUT_LABEL_BY_FREQ,
} from "./loanApplicationUtils";

export default function StepEmploymentAndTerms({
  form,
  onChange,
  employment,
  setEmployment,
  customerAccounts,
  preview,
  foirSummary,
}) {
  return (
    <>
      <SectionCard
        icon={Briefcase}
        title="Employment / Business Profile"
        subtitle="Verify borrower occupation stability and repayment source."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Employment Type</label>
            <select
              value={employment.employmentType}
              onChange={(e) =>
                setEmployment((p) => ({ ...p, employmentType: e.target.value }))
              }
              className={INPUT_CLASS}
            >
              <option value="salaried">Salaried</option>
              <option value="self_employed">Self-Employed / Professional</option>
              <option value="business">Business Owner / Trader</option>
              <option value="agriculture">Agriculture / Allied</option>
              <option value="retired">Retired / Pensioner</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Employer / Business Name</label>
            <input
              type="text"
              value={employment.employerOrBusinessName}
              onChange={(e) =>
                setEmployment((p) => ({
                  ...p,
                  employerOrBusinessName: e.target.value,
                }))
              }
              maxLength={120}
              placeholder="e.g. Utkal Agro Traders / TCS"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Designation / Business Nature</label>
            <input
              type="text"
              value={employment.designationOrNature}
              onChange={(e) =>
                setEmployment((p) => ({
                  ...p,
                  designationOrNature: e.target.value,
                }))
              }
              maxLength={100}
              placeholder="e.g. Senior Engineer / Retail Hardware"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Experience / Vintage (Years)</label>
            <input
              type="number"
              min="0"
              max="70"
              step="0.5"
              value={employment.workExperienceYears}
              onChange={(e) =>
                setEmployment((p) => ({
                  ...p,
                  workExperienceYears: e.target.value,
                }))
              }
              placeholder="e.g. 4"
              className={`${INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard
        icon={Calculator}
        title="Loan Terms & Eligibility Assessment"
        subtitle="Configure principal, tenure, disbursement mode, and borrower FOIR capacity."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className={LABEL_CLASS}>Loan Amount (INR) *</label>
              <input
                type="number"
                name="principalAmount"
                value={form.principalAmount}
                onChange={onChange}
                min="100"
                step="0.01"
                placeholder="e.g. 50000"
                required
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Interest Rate (% p.a.) *</label>
              <input
                type="number"
                name="interestRate"
                value={form.interestRate}
                onChange={onChange}
                min="0"
                max="48"
                step="0.01"
                placeholder="e.g. 14"
                required
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                {TENURE_INPUT_LABEL_BY_FREQ[form.repaymentFrequency] ||
                  "Installments *"}
              </label>
              <input
                type="number"
                name="installmentsCount"
                value={form.installmentsCount}
                onChange={onChange}
                min="1"
                max="1825"
                required
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Processing Fee (%)</label>
              <input
                type="number"
                name="processingFeePercent"
                value={form.processingFeePercent}
                onChange={onChange}
                min="0"
                max="10"
                step="0.1"
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Disbursement Savings Account</label>
            <select
              name="disbursementAccountId"
              value={form.disbursementAccountId}
              onChange={onChange}
              className={INPUT_CLASS}
            >
              <option value="">Cash / Direct Payout</option>
              {customerAccounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.accountNumber}
                </option>
              ))}
            </select>
          </div>

          {form.disbursementAccountId && (
            <label className="flex items-center gap-2.5 rounded-lg border border-blue-200/80 bg-blue-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="autoDebitEnabled"
                checked={form.autoDebitEnabled}
                onChange={onChange}
                className="rounded border-gray-300 accent-blue-900"
              />
              Enable Standing Instruction (SI) Auto-Debit on EMI due dates from this savings account
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Monthly Income (INR) *</label>
              <input
                type="number"
                name="monthlyIncome"
                value={form.monthlyIncome}
                onChange={onChange}
                min="1"
                step="0.01"
                required
                placeholder="Used for 50% FOIR eligibility check"
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Existing Monthly Obligations (INR)
              </label>
              <input
                type="number"
                name="existingMonthlyObligations"
                value={form.existingMonthlyObligations}
                onChange={onChange}
                min="0"
                step="0.01"
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>
          </div>

          {preview && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Live EMI &amp; Disbursal Preview
                </span>
                {foirSummary && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      foirSummary.eligible
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {foirSummary.eligible ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <AlertCircle size={13} />
                    )}
                    FOIR {foirSummary.ratioPercent.toFixed(1)}%{" "}
                    {foirSummary.eligible ? "(Eligible ≤ 50%)" : "(Exceeds 50% limit)"}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">
                    {INSTALLMENT_LABEL_BY_FREQ[form.repaymentFrequency] ||
                      "Installment"}
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-blue-900 tabular-nums">
                    {formatINR(preview.emi)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Processing Fee</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900 tabular-nums">
                    {formatINR(preview.processingFee)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Net Disbursal</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                    {formatINR(preview.netDisbursal)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Total Interest</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900 tabular-nums">
                    {formatINR(preview.totalInterest)}
                  </p>
                </div>
              </div>

              {foirSummary && form.repaymentFrequency !== "monthly" && (
                <p className="text-[11px] text-slate-500">
                  Monthly equivalent obligation for FOIR:{" "}
                  <strong className="font-mono text-slate-700 tabular-nums">
                    {formatINR(foirSummary.monthlyEquivalentInstallment)}/mo
                  </strong>
                </p>
              )}

              {foirSummary && !foirSummary.eligible && (
                <p className="text-xs text-red-700">
                  Maximum eligible EMI at 50% FOIR is{" "}
                  <strong className="font-mono tabular-nums">
                    {formatINR(foirSummary.maxEligibleEmi)}
                  </strong>
                  . Increase tenure or reduce requested principal.
                </p>
              )}
            </div>
          )}
        </div>
      </SectionCard>
    </>
  );
}
