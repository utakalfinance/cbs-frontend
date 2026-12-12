import { Briefcase, Shield, Users } from "lucide-react";
import {
  ASSET_CLASS_STYLE,
  LOAN_STATUS_STYLE,
  formatDate,
  formatINR,
  getInstallmentFrequencyLabel,
  getInstallmentFrequencyShortLabel,
} from "./loanDetailsUtils";

export default function LoanSummarySection({
  loan,
  canRepayAutoDebit,
  processing,
  onToggleAutoDebit,
}) {
  const emp = loan.employmentProfile;
  const hasEmployment =
    emp &&
    (emp.employmentType ||
      emp.employerOrBusinessName ||
      emp.designationOrNature);
  const col = loan.collateral || {};
  const hasGoldCol =
    col.goldNetWeightGrams != null || col.goldValuationPaise != null;
  const hasVehicleCol = Boolean(
    col.vehicleMakeModel || col.vehicleExShowroomPaise
  );
  const hasOtherCol = Boolean(
    col.assetDescription || col.estimatedValuePaise != null
  );
  const hasCollateralSection =
    hasGoldCol ||
    hasVehicleCol ||
    hasOtherCol ||
    Boolean(loan.collateralDetails);

  return (
    <>
      {/* Loan Summary Card */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 text-sm shadow-2xs">
        <div>
          <p className="text-xs text-slate-500">Loan Number</p>
          <p className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-gray-900 tabular-nums">
            {loan.loanNumber}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Borrower</p>
          <p className="mt-0.5 font-medium text-gray-900">
            {loan.customer?.fullName || "-"}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Type / Frequency / Rate</p>
          <p className="mt-0.5 font-medium text-gray-900 capitalize">
            {loan.loanProduct?.productName || `${loan.loanType} Loan`} (
            {getInstallmentFrequencyShortLabel(loan.repaymentFrequency)}
            {" • "}
            {loan.interestRate}%)
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Status</p>
          <span
            className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
              LOAN_STATUS_STYLE[loan.status] || LOAN_STATUS_STYLE.closed
            }`}
          >
            {loan.status}
          </span>
        </div>
        <div>
          <p className="text-xs text-slate-500">Principal</p>
          <p className="mt-0.5 font-mono font-semibold text-gray-900 tabular-nums">
            {formatINR(loan.principalAmount)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">
            {getInstallmentFrequencyLabel(loan.repaymentFrequency)}
          </p>
          <p className="mt-0.5 font-mono font-medium text-gray-900 tabular-nums">
            {formatINR(loan.emiAmount)}
            {loan.installmentsCount ? ` × ${loan.installmentsCount}` : ""}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Outstanding Principal</p>
          <p className="mt-0.5 font-mono font-semibold text-blue-900 tabular-nums">
            {formatINR(loan.outstandingPrincipal)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Disbursement A/C</p>
          <p className="mt-0.5 font-mono text-xs sm:text-sm font-medium text-gray-900 tabular-nums">
            {loan.disbursementAccount?.accountNumber || "Cash / Counter"}
          </p>
        </div>
        {loan.loanType === "group" &&
          Array.isArray(loan.groupMembers) &&
          loan.groupMembers.length > 0 && (
            <div className="col-span-2 sm:col-span-4 border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-500">
                Group Members ({loan.groupMembers.length})
                {loan.groupName ? ` • ${loan.groupName}` : ""}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {loan.groupMembers.map((m, idx) => (
                  <span
                    key={m._id || idx}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-gray-800"
                  >
                    <span className="font-medium">{m.fullName || "-"}</span>
                    {m.customerCode && (
                      <span className="font-mono text-[11px] text-slate-500">
                        ({m.customerCode})
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        {loan.branch?.branchCode && (
          <div>
            <p className="text-xs text-slate-500">Branch</p>
            <p className="mt-0.5 text-xs font-medium text-gray-900">
              {loan.branch.branchCode} — {loan.branch.branchName}
            </p>
          </div>
        )}
        {loan.status === "disbursed" && (
          <div>
            <p className="text-xs text-slate-500">Asset Class / DPD</p>
            <span
              className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                ASSET_CLASS_STYLE[loan.assetClassification || "standard"]
                  ?.cls || ASSET_CLASS_STYLE.standard.cls
              }`}
            >
              {ASSET_CLASS_STYLE[loan.assetClassification || "standard"]
                ?.label || "Standard"}{" "}
              • {loan.dpd || 0}d
            </span>
          </div>
        )}
        {loan.purpose && (
          <div className="col-span-2 sm:col-span-2">
            <p className="text-xs text-slate-500">Purpose</p>
            <p className="mt-0.5 text-xs sm:text-sm text-gray-800">
              {loan.purpose}
            </p>
          </div>
        )}
      </div>

      {/* Standing Instruction (SI) Auto-Debit Mandate Strip */}
      {loan.disbursementAccount &&
        !["rejected", "closed"].includes(loan.status) && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs text-xs">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-900">
                  Standing Instruction (SI) Auto-Debit
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    loan.autoDebitEnabled
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  {loan.autoDebitEnabled ? "Active" : "Paused"}
                </span>
              </div>
              <p className="text-slate-500">
                Linked Savings A/C:{" "}
                <span className="font-mono font-medium text-slate-700">
                  {loan.disbursementAccount.accountNumber}
                </span>
                {loan.autoDebitLastAttemptAt && (
                  <>
                    {" "}
                    • Last run: {formatDate(loan.autoDebitLastAttemptAt)} (
                    {(loan.autoDebitLastStatus || "ran").replaceAll("_", " ")})
                  </>
                )}
              </p>
              {loan.autoDebitLastFailureReason && (
                <p className="text-amber-700">
                  Last SI note: {loan.autoDebitLastFailureReason}
                </p>
              )}
            </div>

            {canRepayAutoDebit && (
              <button
                type="button"
                disabled={processing}
                onClick={onToggleAutoDebit}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  loan.autoDebitEnabled
                    ? "border-slate-300 bg-white text-gray-700 hover:bg-slate-50"
                    : "border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100"
                }`}
              >
                {loan.autoDebitEnabled ? "Pause Auto-Debit" : "Enable Auto-Debit"}
              </button>
            )}
          </div>
        )}

      {/* Origination Context: Employment, Collateral & Guarantor */}
      {(hasEmployment ||
        hasCollateralSection ||
        loan.guarantor?.hasGuarantor) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hasEmployment && (
            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <Briefcase size={15} className="text-blue-900" />
                <span className="font-semibold uppercase tracking-wide text-slate-600">
                  Employment &amp; Income
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500">Type</span>
                  <p className="font-medium capitalize text-gray-900">
                    {(emp.employmentType || "-").replaceAll("_", " ")}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Experience</span>
                  <p className="font-mono font-medium text-gray-900">
                    {emp.workExperienceYears != null
                      ? `${emp.workExperienceYears} yrs`
                      : "-"}
                  </p>
                </div>
                {emp.employerOrBusinessName && (
                  <div className="col-span-2">
                    <span className="text-slate-500">Employer / Business</span>
                    <p className="font-medium text-gray-900">
                      {emp.employerOrBusinessName}
                      {emp.designationOrNature
                        ? ` (${emp.designationOrNature})`
                        : ""}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {loan.guarantor?.hasGuarantor && (
            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <Users size={15} className="text-blue-900" />
                <span className="font-semibold uppercase tracking-wide text-slate-600">
                  Guarantor / Co-Signer
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500">Name</span>
                  <p className="font-medium text-gray-900">
                    {loan.guarantor.fullName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Relationship</span>
                  <p className="font-medium text-gray-900">
                    {loan.guarantor.relationship}
                  </p>
                </div>
                {loan.guarantor.phone && (
                  <div>
                    <span className="text-slate-500">Mobile</span>
                    <p className="font-mono text-gray-900">
                      {loan.guarantor.phone}
                    </p>
                  </div>
                )}
                {loan.guarantor.panNumber && (
                  <div>
                    <span className="text-slate-500">PAN</span>
                    <p className="font-mono text-gray-900">
                      {loan.guarantor.panNumber}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {hasCollateralSection && (
            <div className="md:col-span-2 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <Shield size={15} className="text-blue-900" />
                  <span className="font-semibold uppercase tracking-wide text-slate-600">
                    Collateral &amp; Security Valuation
                  </span>
                </div>
                {col.ltvPercent != null && (
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono font-semibold text-blue-900 tabular-nums">
                    LTV {col.ltvPercent}%
                  </span>
                )}
              </div>

              {hasGoldCol && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-500">Gross / Net Weight</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.goldGrossWeightGrams ?? "-"}g /{" "}
                      {col.goldNetWeightGrams ?? "-"}g
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Purity &amp; Rate</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.goldPurityKarat ? `${col.goldPurityKarat}K` : "-"} •{" "}
                      {col.goldRatePerGramPaise
                        ? `${formatINR(col.goldRatePerGramPaise / 100)}/g`
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Appraised Value</span>
                    <p className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {col.goldValuationPaise != null
                        ? formatINR(col.goldValuationPaise / 100)
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Packet Ref</span>
                    <p className="font-mono font-medium text-gray-900">
                      {col.goldPacketNumber || "-"}
                    </p>
                  </div>
                </div>
              )}

              {hasVehicleCol && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-500">Vehicle</span>
                    <p className="font-medium text-gray-900">
                      {col.vehicleMakeModel || "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">IDV / Ex-Showroom</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.vehicleExShowroomPaise != null
                        ? formatINR(col.vehicleExShowroomPaise / 100)
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">RC Number</span>
                    <p className="font-mono font-medium text-gray-900">
                      {col.vehicleRegistrationNo || "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Chassis / Dealer</span>
                    <p className="font-mono text-gray-800">
                      {col.vehicleChassisNo || col.dealerName || "-"}
                    </p>
                  </div>
                </div>
              )}

              {hasOtherCol && !hasGoldCol && !hasVehicleCol && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">
                      Security Description
                    </span>
                    <p className="font-medium text-gray-900">
                      {col.assetDescription || "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Estimated Value</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.estimatedValuePaise != null
                        ? formatINR(col.estimatedValuePaise / 100)
                        : "-"}
                    </p>
                  </div>
                </div>
              )}

              {loan.collateralDetails && (
                <p className="text-slate-600 pt-1">
                  <strong>Notes:</strong> {loan.collateralDetails}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
