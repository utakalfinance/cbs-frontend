import { Building2, Users } from "lucide-react";
import SectionCard from "./SectionCard";
import { INPUT_CLASS, LABEL_CLASS } from "./accountFormUtils";

export default function JointAndCorporateSection({
  accountMode,
  modeOfOperation,
  onModeOfOperationChange,
  coHolderSearch,
  onCoHolderSearchChange,
  jointHolders,
  adultCoHolderCandidates,
  onAddJointHolder,
  onJointChange,
  onRemoveJointHolder,
  authorizedSignatories,
  onAddSignatory,
  onSignatoryChange,
  onRemoveSignatory,
}) {
  if (accountMode === "joint") {
    return (
      <SectionCard
        icon={Users}
        title="Joint Account Holders & Mode of Operation"
        subtitle="Search and add up to 4 KYC-verified adult co-holders."
        action={
          <button
            type="button"
            onClick={onAddJointHolder}
            disabled={jointHolders.length >= 4}
            className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors disabled:opacity-50"
          >
            + Add Co-Holder
          </button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Mode of Operation *</label>
              <select
                value={modeOfOperation}
                onChange={(e) => onModeOfOperationChange(e.target.value)}
                className={INPUT_CLASS}
                required
              >
                <option value="either_or_survivor">Either or Survivor</option>
                <option value="former_or_survivor">Former or Survivor</option>
                <option value="jointly">Jointly (All Holders Sign)</option>
                <option value="anyone_or_survivor">Anyone or Survivor</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>Search Co-Holders</label>
              <input
                type="text"
                value={coHolderSearch}
                onChange={(e) => onCoHolderSearchChange(e.target.value)}
                placeholder="Search co-holder name, code, or phone..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {jointHolders.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-lg border border-gray-200 bg-slate-50/70 p-2.5"
              >
                <div className="sm:col-span-6">
                  <select
                    value={row.customerId}
                    onChange={(e) =>
                      onJointChange(idx, "customerId", e.target.value)
                    }
                    className={INPUT_CLASS}
                    required
                  >
                    <option value="">Select verified adult co-holder</option>
                    {adultCoHolderCandidates.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.fullName} — {c.customerCode}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={row.relationship}
                    onChange={(e) =>
                      onJointChange(idx, "relationship", e.target.value)
                    }
                    placeholder="Relationship (e.g. Spouse)"
                    maxLength={60}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="sm:col-span-2 text-right">
                  {jointHolders.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveJointHolder(idx)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>
    );
  }

  if (accountMode === "corporate") {
    return (
      <SectionCard
        icon={Building2}
        title="Corporate Signing Mandate & Authorized Signatories"
        subtitle="Specify board/partnership signing instructions and authorized signatories."
        action={
          <button
            type="button"
            onClick={onAddSignatory}
            className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
          >
            + Add Signatory
          </button>
        }
      >
        <div className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Corporate Signing Mandate *</label>
            <select
              value={modeOfOperation}
              onChange={(e) => onModeOfOperationChange(e.target.value)}
              className={INPUT_CLASS}
              required
            >
              <option value="authorized_signatory">
                Authorized Signatory (As per Board Resolution)
              </option>
              <option value="any_two_jointly">
                Any Two Signatories Jointly
              </option>
              <option value="sole_proprietor">Sole Proprietor</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {authorizedSignatories.map((sig, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-lg border border-gray-200 bg-slate-50/70 p-2.5"
              >
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={sig.name}
                    onChange={(e) =>
                      onSignatoryChange(idx, "name", e.target.value)
                    }
                    placeholder="Signatory Full Name *"
                    maxLength={100}
                    required
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={sig.designation}
                    onChange={(e) =>
                      onSignatoryChange(idx, "designation", e.target.value)
                    }
                    placeholder="Designation (e.g. Director / Partner)"
                    maxLength={80}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={sig.idNumberMasked}
                    onChange={(e) =>
                      onSignatoryChange(idx, "idNumberMasked", e.target.value)
                    }
                    placeholder="ID / PAN (optional)"
                    maxLength={30}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="sm:col-span-1 text-right">
                  {authorizedSignatories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveSignatory(idx)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Del
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>
    );
  }

  return null;
}
