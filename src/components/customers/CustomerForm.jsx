import { useState } from "react";
import api from "../../lib/api";
import CustomerBasicAndGuardianSections from "./form/CustomerBasicAndGuardianSections";
import CustomerAddressAndRiskSections from "./form/CustomerAddressAndRiskSections";
import CustomerKycTaxSection from "./form/CustomerKycTaxSection";
import {
  buildCustomerPayload,
  buildInitialCustomerForm,
  calcAge,
  getAgeTypeError,
  getDobDateBounds,
} from "./form/customerFormUtils";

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
  const [form, setForm] = useState(() =>
    buildInitialCustomerForm(customer, branches, canPickBranch)
  );
  const [dupWarning, setDupWarning] = useState("");
  const [dateBounds] = useState(getDobDateBounds);

  const defaultBranch = branches.find((b) => b.isHeadOffice) || branches[0];
  const resolvedHomeBranch =
    form.homeBranch ||
    (!customer && canPickBranch && defaultBranch ? defaultBranch._id : "");

  const age = calcAge(form.dateOfBirth);
  const isMinor = (age !== null && age < 18) || form.customerType === "minor";
  const ageTypeError = getAgeTypeError(age, form.customerType);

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
    if (field === "panNumber" && !/^[A-Za-z]{5}\d{4}[A-Za-z]$/.test(trimmed))
      return;

    try {
      const { data } = await api.post("/customers/check-duplicate", {
        [field]: trimmed,
        excludeCustomerId: customer?._id,
      });
      if (data?.duplicate) {
        setDupWarning(
          data.message || "Duplicate customer identifier detected."
        );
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
    const payload = buildCustomerPayload(form, {
      customer,
      isMinor,
      resolvedHomeBranch,
    });
    onSubmit(payload);
  };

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

      <CustomerBasicAndGuardianSections
        customer={customer}
        branches={branches}
        canPickBranch={canPickBranch}
        userBranchCode={userBranchCode}
        form={form}
        resolvedHomeBranch={resolvedHomeBranch}
        age={age}
        isMinor={isMinor}
        ageTypeError={ageTypeError}
        dateBounds={dateBounds}
        onChange={handleChange}
        onRunDuplicateCheck={runDuplicateCheck}
      />

      <CustomerAddressAndRiskSections form={form} onChange={handleChange} />

      <CustomerKycTaxSection
        customer={customer}
        form={form}
        todayIso={dateBounds.todayIso}
        onChange={handleChange}
        onRunDuplicateCheck={runDuplicateCheck}
      />

      {/* Sticky Drawer Action Bar */}
      <div className="sticky -bottom-5 -mx-6 mt-2 flex items-center justify-between gap-3 border-t border-gray-200 bg-white/95 px-6 py-3.5 backdrop-blur-xs z-10">
        <p className="hidden sm:block text-xs text-gray-500">
          Fields marked with{" "}
          <span className="font-semibold text-gray-700">*</span> are required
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
