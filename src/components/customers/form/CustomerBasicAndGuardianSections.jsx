import { Building2, ShieldAlert, User } from "lucide-react";
import CustomerSectionCard from "./CustomerSectionCard";
import { COMM_PREFS, INPUT_CLASS, LABEL_CLASS } from "./customerFormUtils";

export default function CustomerBasicAndGuardianSections({
  customer,
  branches,
  canPickBranch,
  userBranchCode,
  form,
  resolvedHomeBranch,
  age,
  isMinor,
  ageTypeError,
  dateBounds,
  onChange,
  onRunDuplicateCheck,
}) {
  return (
    <>
      {/* 1. Classification & Home Branch */}
      <CustomerSectionCard
        icon={Building2}
        title="Customer Classification & Branch"
        subtitle="Select customer category and primary servicing branch."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Customer Type</label>
            <select
              name="customerType"
              value={isMinor ? "minor" : form.customerType}
              onChange={onChange}
              disabled={age !== null && age < 18}
              className={INPUT_CLASS}
            >
              <option value="individual">Individual</option>
              <option value="minor">Minor (Below 18)</option>
              <option value="senior_citizen">Senior Citizen (60+)</option>
              <option value="staff">Bank Staff</option>
              <option value="corporate">Corporate / Institution</option>
            </select>
          </div>

          {customer?.homeBranch ? (
            <div>
              <label className={LABEL_CLASS}>Home Branch</label>
              <input
                readOnly
                value={`${customer.homeBranch.branchCode} - ${customer.homeBranch.branchName}`}
                className={`${INPUT_CLASS} bg-gray-100 text-gray-600 cursor-not-allowed`}
              />
              {canPickBranch && (
                <p className="text-[11px] text-gray-500 mt-1">
                  To move branches, use Branch Transfer in the 360° Profile.
                </p>
              )}
            </div>
          ) : canPickBranch ? (
            branches.length > 0 ? (
              <div>
                <label className={LABEL_CLASS}>Home Branch *</label>
                <select
                  name="homeBranch"
                  value={resolvedHomeBranch}
                  onChange={onChange}
                  required
                  className={INPUT_CLASS}
                >
                  <option value="">Select home branch</option>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.branchCode} - {b.branchName}
                      {b.isHeadOffice ? " (Head Office)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className={LABEL_CLASS}>Home Branch</label>
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  No active branches exist yet. Create an active branch in{" "}
                  <strong>Branches</strong> first to assign a Home Branch.
                </div>
              </div>
            )
          ) : (
            <div>
              <label className={LABEL_CLASS}>Home Branch</label>
              <input
                readOnly
                value={
                  userBranchCode
                    ? `Assigned Branch: ${userBranchCode}`
                    : "Head Office fallback (your user has no branchCode)"
                }
                className={`${INPUT_CLASS} bg-gray-100 text-gray-600 cursor-not-allowed`}
              />
            </div>
          )}
        </div>
      </CustomerSectionCard>

      {/* 2. Personal & Contact Information */}
      <CustomerSectionCard
        icon={User}
        title="Personal & Contact Information"
        subtitle="Primary identity, date of birth, and alert preferences."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Full Name *</label>
            <input
              name="fullName"
              value={form.fullName}
              onChange={onChange}
              placeholder="Enter customer full name"
              className={INPUT_CLASS}
              required
              minLength={2}
              maxLength={100}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Father / Spouse Name</label>
            <input
              name="fatherOrSpouseName"
              value={form.fatherOrSpouseName}
              onChange={onChange}
              className={INPUT_CLASS}
              maxLength={100}
              placeholder="Enter father or spouse name"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Date of Birth *
              {age !== null && (
                <span className="ml-2 text-[11px] font-normal text-gray-500">
                  (Age: {age} yrs)
                </span>
              )}
            </label>
            <input
              type="date"
              name="dateOfBirth"
              value={form.dateOfBirth}
              onChange={onChange}
              min={
                form.customerType === "minor"
                  ? dateBounds.minMinorDobIso
                  : undefined
              }
              max={
                form.customerType === "senior_citizen"
                  ? dateBounds.maxSeniorDobIso
                  : dateBounds.todayIso
              }
              className={`${INPUT_CLASS} ${ageTypeError ? "border-red-500 focus:border-red-600 focus:ring-red-100" : ""}`}
              required
            />
            {ageTypeError && (
              <p className="mt-1 text-xs text-red-600">{ageTypeError}</p>
            )}
          </div>

          <div>
            <label className={LABEL_CLASS}>Gender</label>
            <select
              name="gender"
              value={form.gender}
              onChange={onChange}
              className={INPUT_CLASS}
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Phone Number *</label>
            <input
              name="phone"
              value={form.phone}
              onChange={onChange}
              onBlur={(e) => onRunDuplicateCheck("phone", e.target.value)}
              placeholder="10-digit mobile number"
              className={INPUT_CLASS}
              inputMode="numeric"
              pattern="[6-9][0-9]{9}"
              maxLength={10}
              required
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Email Address</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={onChange}
              onBlur={(e) => onRunDuplicateCheck("email", e.target.value)}
              placeholder="name@example.com"
              className={INPUT_CLASS}
            />
          </div>

          <div className="md:col-span-2">
            <label className={LABEL_CLASS}>Communication Preference</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COMM_PREFS.map((opt) => {
                const selected = form.communicationPreference === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex items-center justify-center rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition ${
                      selected
                        ? "border-blue-900 bg-blue-50 text-blue-900 ring-1 ring-blue-900/15"
                        : "border-gray-200 bg-gray-50/70 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <input
                      type="radio"
                      name="communicationPreference"
                      value={opt.value}
                      checked={selected}
                      onChange={onChange}
                      className="sr-only"
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </CustomerSectionCard>

      {/* Guardian Details (if Minor) */}
      {isMinor && (
        <CustomerSectionCard
          icon={ShieldAlert}
          tone="amber"
          title="Guardian Details (Required for Minor)"
          subtitle="Provide legal parent or guardian details for minor account operation."
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>Guardian Full Name *</label>
              <input
                name="guardian.name"
                value={form.guardian.name}
                onChange={onChange}
                className={INPUT_CLASS}
                required={isMinor}
                maxLength={100}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Relationship *</label>
              <select
                name="guardian.relationship"
                value={form.guardian.relationship}
                onChange={onChange}
                className={INPUT_CLASS}
                required={isMinor}
              >
                <option value="">Select relationship</option>
                <option value="father">Father</option>
                <option value="mother">Mother</option>
                <option value="legal_guardian">Legal Guardian</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Guardian Mobile</label>
              <input
                name="guardian.phone"
                value={form.guardian.phone}
                onChange={onChange}
                className={INPUT_CLASS}
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
              />
            </div>
          </div>
        </CustomerSectionCard>
      )}
    </>
  );
}
