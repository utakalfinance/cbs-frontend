import { FileText, Plus, Shield, Trash2, Upload, Users } from "lucide-react";
import { SectionCard } from "./LoanFormShared";
import {
  createEmptyDoc,
  DOC_TYPE_OPTIONS,
  formatINR,
  INPUT_CLASS,
  LABEL_CLASS,
} from "./loanApplicationUtils";

const COLLATERAL_META_BY_TYPE = {
  gold: {
    title: "Gold Pledge Valuation & LTV Check",
    subtitle: "Capture ornament weights, purity, and validate RBI LTV cap.",
  },
  vehicle: {
    title: "Vehicle Asset & Margin Details",
    subtitle: "Record vehicle details, invoice valuation, and down payment margin.",
  },
  group: {
    title: "Group Loan & Security Details",
    subtitle: "Specify group / JLG details, loan purpose, and optional security.",
  },
  business: {
    title: "Security / Collateral Details",
    subtitle: "Specify loan purpose and any pledged asset or collateral.",
  },
  other: {
    title: "Security / Collateral Details",
    subtitle: "Specify loan purpose and any pledged asset or collateral.",
  },
  personal: {
    title: "Loan Purpose & Optional Security",
    subtitle: "Specify loan purpose and any pledged asset or collateral.",
  },
};

export default function StepSecurityAndDocs({
  form,
  onChange,
  loanType,
  collateral,
  setCollateral,
  goldLtv,
  vehicleLtv,
  guarantor,
  setGuarantor,
  prefillData,
  documents,
  setDocuments,
  onDocFileChange,
}) {
  const collateralMeta =
    COLLATERAL_META_BY_TYPE[loanType] || COLLATERAL_META_BY_TYPE.personal;

  const fillGuarantorFrom = (source, fallbackRelationship) => {
    setGuarantor({
      hasGuarantor: true,
      fullName: source.fullName || "",
      relationship: source.relationship || fallbackRelationship,
      phone: source.mobile || "",
      panNumber: "",
      monthlyIncome: "",
      address: source.address || "",
    });
  };

  return (
    <>
      <SectionCard
        icon={Shield}
        title={collateralMeta.title}
        subtitle={collateralMeta.subtitle}
      >
        <div className="space-y-4">
          {loanType === "gold" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Gross Weight (grams) *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    required
                    value={collateral.goldGrossWeightGrams}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldGrossWeightGrams: e.target.value,
                      }))
                    }
                    placeholder="e.g. 22.5"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Net Gold Weight (grams) *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    required
                    value={collateral.goldNetWeightGrams}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldNetWeightGrams: e.target.value,
                      }))
                    }
                    placeholder="e.g. 20.0"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Purity (Karat) *</label>
                  <select
                    value={collateral.goldPurityKarat}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldPurityKarat: e.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="22">22K (916 Hallmarked)</option>
                    <option value="24">24K (999 Pure)</option>
                    <option value="20">20K</option>
                    <option value="18">18K</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Gold Rate (₹ / gram) *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={collateral.goldRatePerGram}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldRatePerGram: e.target.value,
                      }))
                    }
                    placeholder="e.g. 6800"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Vault Packet / Seal Number</label>
                  <input
                    type="text"
                    value={collateral.goldPacketNumber}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldPacketNumber: e.target.value,
                      }))
                    }
                    maxLength={60}
                    placeholder="e.g. PKT-GLD-2026-041"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>

              {goldLtv && (
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    goldLtv.eligible
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-900"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Appraised Value:{" "}
                      <strong className="font-mono tabular-nums">
                        {formatINR(goldLtv.valuation)}
                      </strong>{" "}
                      • Max Eligible ({goldLtv.maxLtv}% LTV):{" "}
                      <strong className="font-mono tabular-nums">
                        {formatINR(goldLtv.maxLoan)}
                      </strong>
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      LTV: {goldLtv.ltvPercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              )}
            </>
          )}

          {loanType === "vehicle" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Vehicle Make &amp; Model *</label>
                  <input
                    type="text"
                    required
                    value={collateral.vehicleMakeModel}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleMakeModel: e.target.value,
                      }))
                    }
                    placeholder="e.g. Maruti Swift VXi 2026"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Dealer / Seller Name</label>
                  <input
                    type="text"
                    value={collateral.dealerName}
                    onChange={(e) =>
                      setCollateral((p) => ({ ...p, dealerName: e.target.value }))
                    }
                    placeholder="Authorized dealership name"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Ex-Showroom / IDV Value (INR) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={collateral.vehicleExShowroom}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleExShowroom: e.target.value,
                      }))
                    }
                    placeholder="e.g. 750000"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Down Payment / Margin (INR)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={collateral.vehicleDownPayment}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleDownPayment: e.target.value,
                      }))
                    }
                    placeholder="e.g. 150000"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>RC / Registration No.</label>
                  <input
                    type="text"
                    value={collateral.vehicleRegistrationNo}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleRegistrationNo: e.target.value,
                      }))
                    }
                    placeholder="e.g. OD02AB1234"
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Chassis / Engine No.</label>
                  <input
                    type="text"
                    value={collateral.vehicleChassisNo}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleChassisNo: e.target.value,
                      }))
                    }
                    placeholder="17-char VIN / Chassis"
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>
              </div>

              {vehicleLtv && (
                <div
                  className={`rounded-xl border p-3 text-xs flex items-center justify-between ${
                    vehicleLtv.eligible
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-900"
                  }`}
                >
                  <span>
                    Max Vehicle Financing LTV: <strong>{vehicleLtv.maxLtv}%</strong>
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    Requested LTV: {vehicleLtv.ltvPercent.toFixed(1)}%
                  </span>
                </div>
              )}
            </>
          )}

          {(loanType === "business" ||
            loanType === "group" ||
            loanType === "other") && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Security / Asset Description
                </label>
                <input
                  type="text"
                  value={collateral.assetDescription}
                  onChange={(e) =>
                    setCollateral((p) => ({
                      ...p,
                      assetDescription: e.target.value,
                    }))
                  }
                  placeholder="e.g. Commercial shop inventory, machinery, FD lien"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Estimated Value (INR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={collateral.estimatedValue}
                  onChange={(e) =>
                    setCollateral((p) => ({
                      ...p,
                      estimatedValue: e.target.value,
                    }))
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Purpose of Loan</label>
              <input
                type="text"
                name="purpose"
                value={form.purpose}
                onChange={onChange}
                placeholder="e.g. Working capital, medical, gold pledge"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Additional Collateral / Notes (Optional)
              </label>
              <input
                type="text"
                name="collateralDetails"
                value={form.collateralDetails}
                onChange={onChange}
                placeholder="Summary remarks on pledged security"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        icon={Users}
        title="Guarantor / Co-Signer"
        subtitle="Attach a co-obligor or personal guarantor if required by policy."
        action={
          (prefillData?.application?.nominee ||
            prefillData?.application?.witness1) && (
            <div className="flex flex-wrap gap-1.5">
              {prefillData.application.nominee && (
                <button
                  type="button"
                  onClick={() =>
                    fillGuarantorFrom(prefillData.application.nominee, "Nominee")
                  }
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100"
                >
                  Fill from Nominee
                </button>
              )}
              {prefillData.application.witness1 && (
                <button
                  type="button"
                  onClick={() =>
                    fillGuarantorFrom(prefillData.application.witness1, "Witness")
                  }
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100"
                >
                  Fill from Witness
                </button>
              )}
            </div>
          )
        }
      >
        <div className="space-y-4">
          <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={guarantor.hasGuarantor}
              onChange={(e) =>
                setGuarantor((p) => ({ ...p, hasGuarantor: e.target.checked }))
              }
              className="rounded border-gray-300 accent-blue-900"
            />
            Include a Guarantor / Co-Signer on this application
          </label>

          {guarantor.hasGuarantor && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLASS}>Guarantor Full Name *</label>
                <input
                  type="text"
                  required={guarantor.hasGuarantor}
                  value={guarantor.fullName}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, fullName: e.target.value }))
                  }
                  placeholder="Enter guarantor name"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Relationship *</label>
                <input
                  type="text"
                  required={guarantor.hasGuarantor}
                  value={guarantor.relationship}
                  onChange={(e) =>
                    setGuarantor((p) => ({
                      ...p,
                      relationship: e.target.value,
                    }))
                  }
                  placeholder="e.g. Spouse, Business Partner, Father"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Mobile Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={guarantor.phone}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder="10-digit mobile"
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>PAN Number</label>
                <input
                  type="text"
                  pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
                  maxLength={10}
                  value={guarantor.panNumber}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, panNumber: e.target.value }))
                  }
                  placeholder="e.g. ABCDE1234F"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Monthly Income (INR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={guarantor.monthlyIncome}
                  onChange={(e) =>
                    setGuarantor((p) => ({
                      ...p,
                      monthlyIncome: e.target.value,
                    }))
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Address</label>
                <input
                  type="text"
                  value={guarantor.address}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, address: e.target.value }))
                  }
                  placeholder="Guarantor residential address"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard
        icon={FileText}
        title="Supporting Documents & File Upload"
        subtitle="Attach income, bank statement, or collateral valuation files (AES-256 encrypted, ≤ 2 MB)."
        action={
          <button
            type="button"
            onClick={() => setDocuments((p) => [...p, createEmptyDoc()])}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
          >
            <Plus size={13} /> Add Document
          </button>
        }
      >
        <div className="space-y-3">
          {documents.map((doc, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Document Type</label>
                  <select
                    value={doc.documentType}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, documentType: e.target.value } : d
                        )
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    {DOC_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Document Reference / Number
                  </label>
                  <input
                    type="text"
                    value={doc.documentNumber}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx
                            ? { ...d, documentNumber: e.target.value }
                            : d
                        )
                      )
                    }
                    placeholder="e.g. Salary slip / Appraisal #042"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50 cursor-pointer">
                  <Upload size={13} className="text-blue-900" />
                  <span>
                    {doc.fileName
                      ? `Attached: ${doc.fileName}`
                      : "Attach File (PDF / JPG / PNG / WebP)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) =>
                      onDocFileChange(idx, e.target.files?.[0], e.target)
                    }
                    className="sr-only"
                  />
                </label>

                {documents.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDocuments((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  );
}
