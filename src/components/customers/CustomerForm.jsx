import { useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  FileCheck2,
  MapPin,
  ShieldAlert,
  User,
} from "lucide-react";
import api from "../../lib/api";

const initialForm = {
  homeBranch: "",
  customerType: "individual",
  fullName: "",
  fatherOrSpouseName: "",
  dateOfBirth: "",
  gender: "",
  phone: "",
  email: "",
  communicationPreference: "both",
  occupation: "",
  annualIncomeRange: "",
  sourceOfFunds: "",
  riskCategory: "low",
  pepFlag: false,
  taxIdType: "pan",
  aadhaarNumber: "",
  panNumber: "",
  kycDocumentType: "",
  kycDocumentNumber: "",
  kycDocumentExpiry: "",
  ovdCoversCurrentAddress: true,
  addressProof: {
    docType: "",
    maskedNumber: "",
  },
  consentAccepted: false,
  address: {
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
  },
  currentAddress: {
    sameAsPermanent: true,
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    residenceType: "",
    yearsAtCurrentAddress: "",
  },
  guardian: {
    name: "",
    relationship: "",
    phone: "",
  },
};

const calcAge = (dobStr) => {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age;
};

const COMM_PREFS = [
  { value: "both", label: "SMS & Email" },
  { value: "sms", label: "SMS Only" },
  { value: "email", label: "Email Only" },
  { value: "none", label: "Opt Out" },
];

function SectionCard({ icon: Icon, title, subtitle, tone = "default", children }) {
  const isAmber = tone === "amber";
  return (
    <section
      className={`rounded-xl border p-4 sm:p-5 shadow-2xs ${
        isAmber
          ? "border-amber-200 bg-amber-50/60"
          : "border-gray-200/90 bg-white"
      }`}
    >
      <div
        className={`flex items-start gap-3 pb-3.5 mb-4 border-b ${
          isAmber ? "border-amber-200/70" : "border-gray-100"
        }`}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            isAmber
              ? "bg-amber-100 text-amber-800"
              : "bg-blue-50 text-blue-900"
          }`}
        >
          <Icon size={16} />
        </div>
        <div className="min-w-0">
          <h3
            className={`text-sm font-semibold ${
              isAmber ? "text-amber-950" : "text-gray-900"
            }`}
          >
            {title}
          </h3>
          {subtitle && (
            <p
              className={`text-xs mt-0.5 ${
                isAmber ? "text-amber-800/80" : "text-gray-500"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function CustomerForm({
  customer,
  branches = [],
  canPickBranch = false,
  userBranchCode = "",
  serverError = "",
  onSubmit,
  onCancel,
  loading,
}) {
  const [form, setForm] = useState(initialForm);
  const [dupWarning, setDupWarning] = useState("");

  useEffect(() => {
    setDupWarning("");
    if (customer) {
      setForm({
        homeBranch: customer.homeBranch?._id || customer.homeBranch || "",
        customerType: customer.customerType || "individual",
        fullName: customer.fullName || "",
        fatherOrSpouseName: customer.fatherOrSpouseName || "",
        dateOfBirth: customer.dateOfBirth
          ? customer.dateOfBirth.slice(0, 10)
          : "",
        gender: customer.gender || "",
        phone: customer.phone || "",
        email: customer.email || "",
        communicationPreference: customer.communicationPreference || "both",
        occupation: customer.occupation || "",
        annualIncomeRange: customer.annualIncomeRange || "",
        sourceOfFunds: customer.sourceOfFunds || "",
        riskCategory: customer.riskCategory || "low",
        pepFlag: Boolean(customer.pepFlag),
        taxIdType: customer.taxIdType || "pan",
        aadhaarNumber: "",
        panNumber: "",
        kycDocumentType:
          customer.kycDocumentType === "pan" ? "" : customer.kycDocumentType || "",
        kycDocumentNumber: "",
        kycDocumentExpiry: customer.kycDocumentExpiry
          ? customer.kycDocumentExpiry.slice(0, 10)
          : "",
        ovdCoversCurrentAddress: customer.ovdCoversCurrentAddress ?? true,
        addressProof: {
          ...initialForm.addressProof,
          ...(customer.addressProof || {}),
        },
        consentAccepted: Boolean(customer.consentAccepted),
        address: {
          ...initialForm.address,
          ...(customer.address || {}),
        },
        currentAddress: {
          ...initialForm.currentAddress,
          ...(customer.currentAddress || {}),
          sameAsPermanent: customer.currentAddress?.sameAsPermanent ?? true,
          yearsAtCurrentAddress:
            customer.currentAddress?.yearsAtCurrentAddress ?? "",
        },
        guardian: {
          ...initialForm.guardian,
          ...(customer.guardian || {}),
        },
      });
    } else {
      const defaultHo = branches.find((b) => b.isHeadOffice) || branches[0];
      setForm({
        ...initialForm,
        homeBranch: canPickBranch && defaultHo ? defaultHo._id : "",
      });
    }
  }, [customer, branches, canPickBranch]);

  const age = calcAge(form.dateOfBirth);
  const isMinor = (age !== null && age < 18) || form.customerType === "minor";

  const ageTypeError = (() => {
    if (age === null) return "";
    if (form.customerType === "minor" && age >= 18) {
      return `Minor customer type requires age below 18 years (entered DOB is ${age} yrs).`;
    }
    if (form.customerType === "senior_citizen" && age < 60) {
      return `Senior Citizen requires age 60 years or above (entered DOB is ${age} yrs).`;
    }
    if (age < 18 && form.customerType !== "minor") {
      return `Customers below 18 years (${age} yrs) must use Minor customer type.`;
    }
    return "";
  })();

  const todayIso = new Date().toISOString().slice(0, 10);
  const minMinorDobIso = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  })();
  const maxSeniorDobIso = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 60);
    return d.toISOString().slice(0, 10);
  })();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name.includes(".")) {
      const [group, field] = name.split(".");
      setForm((prev) => ({
        ...prev,
        [group]: {
          ...prev[group],
          [field]: type === "checkbox" ? checked : value,
        },
      }));
    } else if (name === "dateOfBirth") {
      const nextAge = calcAge(value);
      setForm((prev) => ({
        ...prev,
        dateOfBirth: value,
        ...(nextAge !== null && nextAge < 18 ? { customerType: "minor" } : {}),
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    }
  };

  const runDuplicateCheck = async (field, val) => {
    const trimmed = String(val || "").trim();
    if (!trimmed) return;
    if (field === "phone" && !/^[6-9]\d{9}$/.test(trimmed)) return;
    if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return;
    if (field === "aadhaarNumber" && !/^\d{12}$/.test(trimmed)) return;
    if (field === "panNumber" && !/^[A-Za-z]{5}\d{4}[A-Za-z]$/.test(trimmed)) return;

    try {
      const { data } = await api.post("/customers/check-duplicate", {
        [field]: trimmed,
        excludeCustomerId: customer?._id,
      });
      if (data?.duplicate) {
        setDupWarning(data.message || "Duplicate customer identifier detected.");
      } else {
        setDupWarning("");
      }
    } catch {
      // ignore pre-check errors; server submit enforces uniqueness authoritatively
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (ageTypeError) return;
    const payload = { ...form };
    if (!payload.homeBranch) delete payload.homeBranch;
    if (!isMinor) delete payload.guardian;
    if (payload.taxIdType === "form_60") {
      delete payload.panNumber;
    }
    if (!["passport", "driving_license"].includes(payload.kycDocumentType)) {
      delete payload.kycDocumentExpiry;
    }
    if (payload.ovdCoversCurrentAddress) {
      delete payload.addressProof;
    }
    if (payload.kycDocumentType === "aadhaar") {
      delete payload.aadhaarNumber;
    }
    if (payload.currentAddress?.sameAsPermanent) {
      payload.currentAddress = {
        sameAsPermanent: true,
        residenceType: payload.currentAddress.residenceType || "",
        yearsAtCurrentAddress:
          payload.currentAddress.yearsAtCurrentAddress !== "" &&
          payload.currentAddress.yearsAtCurrentAddress !== null
            ? Number(payload.currentAddress.yearsAtCurrentAddress)
            : null,
      };
    } else if (payload.currentAddress) {
      payload.currentAddress = {
        ...payload.currentAddress,
        yearsAtCurrentAddress:
          payload.currentAddress.yearsAtCurrentAddress !== "" &&
          payload.currentAddress.yearsAtCurrentAddress !== null
            ? Number(payload.currentAddress.yearsAtCurrentAddress)
            : null,
      };
    }

    if (customer) {
      if (customer.homeBranch?._id || customer.homeBranch) {
        delete payload.homeBranch;
      }
      if (!payload.aadhaarNumber?.trim()) delete payload.aadhaarNumber;
      if (!payload.panNumber?.trim()) delete payload.panNumber;
      if (!payload.kycDocumentNumber?.trim()) delete payload.kycDocumentNumber;
    }

    onSubmit(payload);
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-1.5 block text-xs font-medium text-gray-700";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {serverError}
        </div>
      )}

      {dupWarning && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs text-amber-900">
          <strong>Duplicate CIF Warning:</strong> {dupWarning}
        </div>
      )}

      {/* 1. Classification & Home Branch */}
      <SectionCard
        icon={Building2}
        title="Customer Classification & Branch"
        subtitle="Select customer category and primary servicing branch."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Customer Type</label>
            <select
              name="customerType"
              value={isMinor ? "minor" : form.customerType}
              onChange={handleChange}
              disabled={age !== null && age < 18}
              className={inputClass}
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
              <label className={labelClass}>Home Branch</label>
              <input
                readOnly
                value={`${customer.homeBranch.branchCode} - ${customer.homeBranch.branchName}`}
                className={`${inputClass} bg-gray-100 text-gray-600 cursor-not-allowed`}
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
                <label className={labelClass}>Home Branch *</label>
                <select
                  name="homeBranch"
                  value={form.homeBranch}
                  onChange={handleChange}
                  required
                  className={inputClass}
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
                <label className={labelClass}>Home Branch</label>
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  No active branches exist yet. Create an active branch in{" "}
                  <strong>Branches</strong> first to assign a Home Branch.
                </div>
              </div>
            )
          ) : (
            <div>
              <label className={labelClass}>Home Branch</label>
              <input
                readOnly
                value={
                  userBranchCode
                    ? `Assigned Branch: ${userBranchCode}`
                    : "Head Office fallback (your user has no branchCode)"
                }
                className={`${inputClass} bg-gray-100 text-gray-600 cursor-not-allowed`}
              />
            </div>
          )}
        </div>
      </SectionCard>

      {/* 2. Personal & Contact Information */}
      <SectionCard
        icon={User}
        title="Personal & Contact Information"
        subtitle="Primary identity, date of birth, and alert preferences."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Enter customer full name"
              className={inputClass}
              required
              minLength={2}
              maxLength={100}
            />
          </div>

          <div>
            <label className={labelClass}>Father / Spouse Name</label>
            <input
              name="fatherOrSpouseName"
              value={form.fatherOrSpouseName}
              onChange={handleChange}
              className={inputClass}
              maxLength={100}
              placeholder="Enter father or spouse name"
            />
          </div>

          <div>
            <label className={labelClass}>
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
              onChange={handleChange}
              min={form.customerType === "minor" ? minMinorDobIso : undefined}
              max={form.customerType === "senior_citizen" ? maxSeniorDobIso : todayIso}
              className={`${inputClass} ${ageTypeError ? "border-red-500 focus:border-red-600 focus:ring-red-100" : ""}`}
              required
            />
            {ageTypeError && (
              <p className="mt-1 text-xs text-red-600">{ageTypeError}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>Gender</label>
            <select
              name="gender"
              value={form.gender}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Phone Number *</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              onBlur={(e) => runDuplicateCheck("phone", e.target.value)}
              placeholder="10-digit mobile number"
              className={inputClass}
              inputMode="numeric"
              pattern="[6-9][0-9]{9}"
              maxLength={10}
              required
            />
          </div>

          <div>
            <label className={labelClass}>Email Address</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              onBlur={(e) => runDuplicateCheck("email", e.target.value)}
              placeholder="name@example.com"
              className={inputClass}
            />
          </div>

          <div className="md:col-span-2">
            <label className={labelClass}>Communication Preference</label>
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
                      onChange={handleChange}
                      className="sr-only"
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Guardian Details (if Minor) */}
      {isMinor && (
        <SectionCard
          icon={ShieldAlert}
          tone="amber"
          title="Guardian Details (Required for Minor)"
          subtitle="Provide legal parent or guardian details for minor account operation."
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Guardian Full Name *</label>
              <input
                name="guardian.name"
                value={form.guardian.name}
                onChange={handleChange}
                className={inputClass}
                required={isMinor}
                maxLength={100}
              />
            </div>
            <div>
              <label className={labelClass}>Relationship *</label>
              <select
                name="guardian.relationship"
                value={form.guardian.relationship}
                onChange={handleChange}
                className={inputClass}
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
              <label className={labelClass}>Guardian Mobile</label>
              <input
                name="guardian.phone"
                value={form.guardian.phone}
                onChange={handleChange}
                className={inputClass}
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
              />
            </div>
          </div>
        </SectionCard>
      )}

      {/* 3. Permanent & Current Address */}
      <SectionCard
        icon={MapPin}
        title="Permanent & Current Address"
        subtitle="Capture registered permanent address and correspondence address if different."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className={labelClass}>Address Line 1</label>
            <input
              name="address.line1"
              value={form.address.line1}
              onChange={handleChange}
              placeholder="House / Flat no., Building, Street"
              className={inputClass}
            />
          </div>

          <div className="md:col-span-2">
            <label className={labelClass}>Address Line 2</label>
            <input
              name="address.line2"
              value={form.address.line2}
              onChange={handleChange}
              placeholder="Locality, Landmark (optional)"
              className={inputClass}
            />
          </div>

          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>City</label>
              <input
                name="address.city"
                value={form.address.city}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>State</label>
              <input
                name="address.state"
                value={form.address.state}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>PIN Code</label>
              <input
                name="address.pincode"
                value={form.address.pincode}
                onChange={handleChange}
                placeholder="6-digit PIN"
                className={inputClass}
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
              />
            </div>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            name="currentAddress.sameAsPermanent"
            checked={form.currentAddress.sameAsPermanent}
            onChange={handleChange}
            className="rounded border-gray-300 accent-blue-900"
          />
          Current / correspondence address is same as permanent address
        </label>

        {!form.currentAddress.sameAsPermanent && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-dashed border-gray-200">
            <div className="md:col-span-2">
              <label className={labelClass}>Current Address Line 1 *</label>
              <input
                name="currentAddress.line1"
                value={form.currentAddress.line1}
                onChange={handleChange}
                required={!form.currentAddress.sameAsPermanent}
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Current Address Line 2</label>
              <input
                name="currentAddress.line2"
                value={form.currentAddress.line2}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Current City *</label>
                <input
                  name="currentAddress.city"
                  value={form.currentAddress.city}
                  onChange={handleChange}
                  required={!form.currentAddress.sameAsPermanent}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Current State *</label>
                <input
                  name="currentAddress.state"
                  value={form.currentAddress.state}
                  onChange={handleChange}
                  required={!form.currentAddress.sameAsPermanent}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Current PIN Code *</label>
                <input
                  name="currentAddress.pincode"
                  value={form.currentAddress.pincode}
                  onChange={handleChange}
                  required={!form.currentAddress.sameAsPermanent}
                  className={inputClass}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Residence Type</label>
              <select
                name="currentAddress.residenceType"
                value={form.currentAddress.residenceType}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select residence type</option>
                <option value="owned">Owned</option>
                <option value="rented">Rented</option>
                <option value="parental">Parental / Family</option>
                <option value="company_provided">Company Provided</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Years at Current Address</label>
              <input
                type="number"
                min={0}
                max={120}
                name="currentAddress.yearsAtCurrentAddress"
                value={form.currentAddress.yearsAtCurrentAddress}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>
        )}
      </SectionCard>

      {/* 4. Occupation & AML Risk */}
      <SectionCard
        icon={Briefcase}
        title="Occupation & AML Risk Profile"
        subtitle="Income band, source of funds, and periodic Re-KYC risk categorization."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Occupation</label>
            <input
              name="occupation"
              value={form.occupation}
              onChange={handleChange}
              placeholder="e.g. Salaried, Self-employed, Retired"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Annual Income Range</label>
            <select
              name="annualIncomeRange"
              value={form.annualIncomeRange}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select income range</option>
              <option value="below_1l">Below ₹1 Lakh</option>
              <option value="1l_to_5l">₹1 Lakh – ₹5 Lakh</option>
              <option value="5l_to_10l">₹5 Lakh – ₹10 Lakh</option>
              <option value="10l_to_25l">₹10 Lakh – ₹25 Lakh</option>
              <option value="above_25l">Above ₹25 Lakh</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Source of Funds</label>
            <input
              name="sourceOfFunds"
              value={form.sourceOfFunds}
              onChange={handleChange}
              placeholder="e.g. Salary, Business Income, Agriculture"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>AML Risk Category</label>
            <select
              name="riskCategory"
              value={form.riskCategory}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="low">Low Risk (10-yr Re-KYC)</option>
              <option value="medium">Medium Risk (8-yr Re-KYC)</option>
              <option value="high">High Risk (2-yr Re-KYC)</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="pepFlag"
                checked={form.pepFlag}
                onChange={handleChange}
                className="rounded border-gray-300 accent-blue-900"
              />
              Politically Exposed Person (PEP) or related to a PEP
            </label>
          </div>
        </div>
      </SectionCard>

      {/* 5. KYC & Tax Identification */}
      <SectionCard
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
                    onChange={handleChange}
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
                    onChange={handleChange}
                    className="accent-blue-900"
                  />
                  <span>Form 60 (No PAN)</span>
                </label>
              </div>
            </div>

            {form.taxIdType === "pan" ? (
              <div>
                <label className={labelClass}>PAN Number</label>
                <input
                  name="panNumber"
                  value={form.panNumber}
                  onChange={handleChange}
                  onBlur={(e) => runDuplicateCheck("panNumber", e.target.value)}
                  className={`${inputClass} uppercase`}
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
                Form 60 declaration recorded. Collect signed Form 60 if deposits exceed statutory PAN thresholds.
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
                <label className={labelClass}>OVD Document Type</label>
                <select
                  name="kycDocumentType"
                  value={form.kycDocumentType}
                  onChange={handleChange}
                  className={inputClass}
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
                <label className={labelClass}>OVD Document Number</label>
                <input
                  name="kycDocumentNumber"
                  value={form.kycDocumentNumber}
                  onChange={handleChange}
                  onBlur={(e) => {
                    if (form.kycDocumentType === "aadhaar") {
                      runDuplicateCheck("aadhaarNumber", e.target.value);
                    }
                  }}
                  className={`${inputClass} ${
                    form.kycDocumentType && form.kycDocumentType !== "aadhaar" ? "uppercase" : ""
                  }`}
                  inputMode={form.kycDocumentType === "aadhaar" ? "numeric" : "text"}
                  pattern={form.kycDocumentType === "aadhaar" ? "[0-9]{12}" : undefined}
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
                  <label className={labelClass}>Document Expiry Date</label>
                  <input
                    type="date"
                    name="kycDocumentExpiry"
                    value={form.kycDocumentExpiry}
                    onChange={handleChange}
                    min={new Date().toISOString().slice(0, 10)}
                    className={inputClass}
                  />
                </div>
              )}

              {form.kycDocumentType && form.kycDocumentType !== "aadhaar" && (
                <div>
                  <label className={labelClass}>
                    Secondary Aadhaar Link (Optional)
                  </label>
                  <input
                    name="aadhaarNumber"
                    value={form.aadhaarNumber}
                    onChange={handleChange}
                    onBlur={(e) => runDuplicateCheck("aadhaarNumber", e.target.value)}
                    className={inputClass}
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
                onChange={handleChange}
                className="rounded border-gray-300 accent-blue-900"
              />
              Primary OVD also serves as Current Address proof
            </label>

            {!form.ovdCoversCurrentAddress && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-dashed border-gray-200">
                <div>
                  <label className={labelClass}>Secondary Address Proof *</label>
                  <select
                    name="addressProof.docType"
                    value={form.addressProof.docType}
                    onChange={handleChange}
                    required={!form.ovdCoversCurrentAddress}
                    className={inputClass}
                  >
                    <option value="">Select address proof</option>
                    <option value="utility_bill">Electricity / Water / Gas Bill</option>
                    <option value="bank_statement">Bank / Post Office Statement</option>
                    <option value="rent_agreement">Registered Rent Agreement</option>
                    <option value="property_tax">Property / Municipal Tax Receipt</option>
                    <option value="other">Other Deemed OVD</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Address Proof Reference / Last 4</label>
                  <input
                    name="addressProof.maskedNumber"
                    value={form.addressProof.maskedNumber}
                    onChange={handleChange}
                    maxLength={60}
                    placeholder="e.g. Consumer No. ****4521"
                    className={inputClass}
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
                onChange={handleChange}
                required
                className="mt-0.5 rounded border-gray-300 accent-blue-900"
              />
              <span>
                Customer has consented to KYC verification and bank terms of service. *
              </span>
            </label>
          )}
        </div>
      </SectionCard>

      {/* Sticky Drawer Action Bar */}
      <div className="sticky -bottom-5 -mx-6 mt-2 flex items-center justify-between gap-3 border-t border-gray-200 bg-white/95 px-6 py-3.5 backdrop-blur-xs z-10">
        <p className="hidden sm:block text-xs text-gray-500">
          Fields marked with <span className="font-semibold text-gray-700">*</span> are required
        </p>
        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading || Boolean(ageTypeError)}
            className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-800 transition-colors disabled:opacity-50"
          >
            {loading
              ? "Saving..."
              : customer
                ? "Update Customer"
                : "Submit for Approval"}
          </button>
        </div>
      </div>
    </form>
  );
}
