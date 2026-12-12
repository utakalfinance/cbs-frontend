import { FileCheck2 } from "lucide-react";
import CustomerSectionCard from "./CustomerSectionCard";
import { INPUT_CLASS, LABEL_CLASS } from "./customerFormUtils";

export default function CustomerKycTaxSection({
  customer,
  form,
  todayIso,
  onChange,
  onRunDuplicateCheck,
}) {
  return (
    <CustomerSectionCard
      icon={FileCheck2}
      title="Tax & KYC Documentation (RBI OVD)"
      subtitle="Capture Tax ID (PAN or Form 60) separately from the primary Officially Valid Document."
    >
      <div className="space-y-4">
        {/* Part A: Tax Identification */}
        <div className="rounded-lg border border-gray-200 bg-slate-50/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
              1. Tax Identification
            </span>
            <div className="flex items-center gap-4 text-xs sm:text-sm">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="taxIdType"
                  value="pan"
                  checked={form.taxIdType === "pan"}
                  onChange={onChange}
                  className="accent-blue-900"
                />
                <span>PAN Card</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="taxIdType"
                  value="form_60"
                  checked={form.taxIdType === "form_60"}
                  onChange={onChange}
                  className="accent-blue-900"
                />
                <span>Form 60 (No PAN)</span>
              </label>
            </div>
          </div>

          {form.taxIdType === "pan" ? (
            <div>
              <label className={LABEL_CLASS}>PAN Number</label>
              <input
                name="panNumber"
                value={form.panNumber}
                onChange={onChange}
                onBlur={(e) => onRunDuplicateCheck("panNumber", e.target.value)}
                className={`${INPUT_CLASS} uppercase`}
                pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
                maxLength={10}
                placeholder={
                  customer?.panMasked
                    ? `On file: ${customer.panMasked} (leave blank to keep)`
                    : "e.g. ABCDE1234F"
                }
              />
            </div>
          ) : (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Form 60 declaration recorded. Collect signed Form 60 if deposits
              exceed statutory PAN thresholds.
            </p>
          )}
        </div>

        {/* Part B: Primary OVD (Identity & Address) */}
        <div className="rounded-lg border border-gray-200 bg-slate-50/80 p-4 space-y-4">
          <span className="block text-xs font-semibold uppercase tracking-wide text-gray-600">
            2. Primary Officially Valid Document (OVD)
          </span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>OVD Document Type</label>
              <select
                name="kycDocumentType"
                value={form.kycDocumentType}
                onChange={onChange}
                className={INPUT_CLASS}
              >
                <option value="">Select OVD document</option>
                <option value="aadhaar">Aadhaar Card (with consent)</option>
                <option value="passport">Passport</option>
                <option value="voter_id">Voter ID (EPIC)</option>
                <option value="driving_license">Driving License</option>
                <option value="nrega_job_card">NREGA Job Card</option>
                <option value="npr_letter">NPR Letter</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>OVD Document Number</label>
              <input
                name="kycDocumentNumber"
                value={form.kycDocumentNumber}
                onChange={onChange}
                onBlur={(e) => {
                  if (form.kycDocumentType === "aadhaar") {
                    onRunDuplicateCheck("aadhaarNumber", e.target.value);
                  }
                }}
                className={`${INPUT_CLASS} ${
                  form.kycDocumentType && form.kycDocumentType !== "aadhaar"
                    ? "uppercase"
                    : ""
                }`}
                inputMode={
                  form.kycDocumentType === "aadhaar" ? "numeric" : "text"
                }
                pattern={
                  form.kycDocumentType === "aadhaar" ? "[0-9]{12}" : undefined
                }
                maxLength={form.kycDocumentType === "aadhaar" ? 12 : 40}
                placeholder={
                  customer?.kycDocumentMasked
                    ? `On file: ${customer.kycDocumentMasked} (leave blank to keep)`
                    : form.kycDocumentType === "aadhaar"
                      ? "12-digit Aadhaar number"
                      : form.kycDocumentType === "voter_id"
                        ? "e.g. ABC1234567"
                        : form.kycDocumentType === "driving_license"
                          ? "e.g. MH1220110012345"
                          : "Enter OVD document number"
                }
              />
            </div>

            {["passport", "driving_license"].includes(form.kycDocumentType) && (
              <div>
                <label className={LABEL_CLASS}>Document Expiry Date</label>
                <input
                  type="date"
                  name="kycDocumentExpiry"
                  value={form.kycDocumentExpiry}
                  onChange={onChange}
                  min={todayIso}
                  className={INPUT_CLASS}
                />
              </div>
            )}

            {form.kycDocumentType && form.kycDocumentType !== "aadhaar" && (
              <div>
                <label className={LABEL_CLASS}>
                  Secondary Aadhaar Link (Optional)
                </label>
                <input
                  name="aadhaarNumber"
                  value={form.aadhaarNumber}
                  onChange={onChange}
                  onBlur={(e) =>
                    onRunDuplicateCheck("aadhaarNumber", e.target.value)
                  }
                  className={INPUT_CLASS}
                  inputMode="numeric"
                  pattern="[0-9]{12}"
                  maxLength={12}
                  placeholder={
                    customer?.aadhaarMasked
                      ? `On file: ${customer.aadhaarMasked} (leave blank to keep)`
                      : "Optional 12-digit Aadhaar"
                  }
                />
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              name="ovdCoversCurrentAddress"
              checked={form.ovdCoversCurrentAddress}
              onChange={onChange}
              className="rounded border-gray-300 accent-blue-900"
            />
            Primary OVD also serves as Current Address proof
          </label>

          {!form.ovdCoversCurrentAddress && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-dashed border-gray-200">
              <div>
                <label className={LABEL_CLASS}>Secondary Address Proof *</label>
                <select
                  name="addressProof.docType"
                  value={form.addressProof.docType}
                  onChange={onChange}
                  required={!form.ovdCoversCurrentAddress}
                  className={INPUT_CLASS}
                >
                  <option value="">Select address proof</option>
                  <option value="utility_bill">
                    Electricity / Water / Gas Bill
                  </option>
                  <option value="bank_statement">
                    Bank / Post Office Statement
                  </option>
                  <option value="rent_agreement">
                    Registered Rent Agreement
                  </option>
                  <option value="property_tax">
                    Property / Municipal Tax Receipt
                  </option>
                  <option value="other">Other Deemed OVD</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  Address Proof Reference / Last 4
                </label>
                <input
                  name="addressProof.maskedNumber"
                  value={form.addressProof.maskedNumber}
                  onChange={onChange}
                  maxLength={60}
                  placeholder="e.g. Consumer No. ****4521"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}
        </div>

        {!customer && (
          <label className="flex items-start gap-2.5 rounded-lg border border-blue-200/80 bg-blue-50/50 px-3.5 py-2.5 text-xs text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              name="consentAccepted"
              checked={form.consentAccepted}
              onChange={onChange}
              required
              className="mt-0.5 rounded border-gray-300 accent-blue-900"
            />
            <span>
              Customer has consented to KYC verification and bank terms of
              service. *
            </span>
          </label>
        )}
      </div>
    </CustomerSectionCard>
  );
}
