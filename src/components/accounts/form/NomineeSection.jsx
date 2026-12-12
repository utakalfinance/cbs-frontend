import { FileCheck2 } from "lucide-react";
import SectionCard from "./SectionCard";
import { INPUT_CLASS, LABEL_CLASS } from "./accountFormUtils";

export default function NomineeSection({
  nomineeOptOut,
  onNomineeOptOutChange,
  nominee,
  onNomineeChange,
  nomineeIsMinor,
  todayDate,
}) {
  return (
    <SectionCard
      icon={FileCheck2}
      title="Nominee Declaration (RBI Form DA-1)"
      subtitle="Record account nominee details or capture customer opt-out declaration."
    >
      <div className="space-y-4">
        <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={nomineeOptOut}
            onChange={(e) => onNomineeOptOutChange(e.target.checked)}
            className="rounded border-gray-300 accent-blue-900"
          />
          Customer opts out of nomination
        </label>

        {nomineeOptOut ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            Nomination opt-out will be recorded on this account. The customer
            can register a nominee later via Account Details.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Nominee Name *</label>
              <input
                type="text"
                name="name"
                value={nominee.name}
                onChange={onNomineeChange}
                placeholder="Enter nominee name"
                maxLength={100}
                required={!nomineeOptOut}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Relationship *</label>
              <select
                name="relationship"
                value={nominee.relationship}
                onChange={onNomineeChange}
                required={!nomineeOptOut}
                className={INPUT_CLASS}
              >
                <option value="">Select relationship</option>
                <option value="spouse">Spouse</option>
                <option value="son">Son</option>
                <option value="daughter">Daughter</option>
                <option value="father">Father</option>
                <option value="mother">Mother</option>
                <option value="brother">Brother</option>
                <option value="sister">Sister</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>Nominee Date of Birth</label>
              <input
                type="date"
                name="dateOfBirth"
                value={nominee.dateOfBirth}
                onChange={onNomineeChange}
                max={todayDate}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Nominee Mobile</label>
              <input
                type="text"
                name="mobile"
                value={nominee.mobile}
                onChange={onNomineeChange}
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                placeholder="10-digit mobile number"
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Nominee Address</label>
              <input
                type="text"
                name="address"
                value={nominee.address}
                onChange={onNomineeChange}
                placeholder="Nominee residential address"
                maxLength={250}
                className={INPUT_CLASS}
              />
            </div>

            {nomineeIsMinor && (
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-amber-200 bg-amber-50/60 p-3.5">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-amber-900">
                    Minor Nominee Guardian Name *
                  </label>
                  <input
                    type="text"
                    name="guardianName"
                    value={nominee.guardianName}
                    onChange={onNomineeChange}
                    placeholder="Guardian full name"
                    maxLength={100}
                    required={nomineeIsMinor}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-amber-900">
                    Guardian Relationship to Nominee
                  </label>
                  <input
                    type="text"
                    name="guardianRelationship"
                    value={nominee.guardianRelationship}
                    onChange={onNomineeChange}
                    placeholder="e.g. Father / Mother"
                    maxLength={60}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
