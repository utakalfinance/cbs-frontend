import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

const generateTempStaffPassword = () => {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const symbols = "@#$%&*";
  const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
  const raw = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    pick(upper),
    pick(digits),
  ];
  return raw.sort(() => Math.random() - 0.5).join("");
};

const initialForm = {
  employeeId: "",
  fullName: "",
  email: "",
  password: "",
  phone: "",
  designation: "",
  department: "operations",
  branchCode: "",
  branchName: "",
  role: "employee",
  joiningDate: new Date().toISOString().slice(0, 10),
  address: { line1: "", city: "", state: "", pincode: "" },
  documentType: "Aadhaar / ID Proof",
  documentNumber: "",
};

const buildInitialEmployeeForm = (employee) =>
  employee
    ? {
        ...initialForm,
        employeeId: employee.employeeId || "",
        fullName: employee.fullName || "",
        email: employee.email || "",
        phone: employee.phone || "",
        designation: employee.designation || "",
        department: employee.department || "operations",
        branchCode: employee.branchCode || "",
        branchName: employee.branchName || "",
        role: employee.role || "employee",
        joiningDate: employee.joiningDate
          ? employee.joiningDate.slice(0, 10)
          : "",
        address: {
          ...initialForm.address,
          ...(employee.address || {}),
        },
      }
    : initialForm;

export default function EmployeeForm({
  employee,
  branches = [],
  onSubmit,
  onCancel,
  loading,
}) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const [form, setForm] = useState(() => buildInitialEmployeeForm(employee));
  const [showPassword, setShowPassword] = useState(false);

  const defaultBranch =
    branches.find((b) => b.branchCode === user?.branchCode) ||
    branches.find((b) => b.isHeadOffice) ||
    branches[0] ||
    null;

  const effectiveBranchCode =
    form.branchCode || defaultBranch?.branchCode || user?.branchCode || "";
  const effectiveBranchName =
    form.branchName ||
    branches.find((b) => b.branchCode === effectiveBranchCode)?.branchName ||
    defaultBranch?.branchName ||
    "";

  const hasCurrentBranchOption =
    !effectiveBranchCode ||
    branches.some((b) => b.branchCode === effectiveBranchCode);

  const handleBranchSelect = (e) => {
    const code = e.target.value;
    const matched = branches.find((b) => b.branchCode === code);
    setForm((prev) => ({
      ...prev,
      branchCode: code,
      branchName: matched?.branchName || prev.branchName,
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith("address.")) {
      const field = name.split(".")[1];
      setForm((prev) => ({
        ...prev,
        address: { ...prev.address, [field]: value },
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (employee) {
      onSubmit({
        fullName: form.fullName,
        phone: form.phone,
        designation: form.designation,
        department: form.department,
        branchCode: effectiveBranchCode,
        branchName: effectiveBranchName,
        role: form.role,
        address: form.address,
      });
    } else {
      onSubmit({
        ...form,
        branchCode: effectiveBranchCode,
        branchName: effectiveBranchName,
        documents: form.documentNumber.trim()
          ? [
              {
                documentType: form.documentType.trim(),
                documentNumber: form.documentNumber.trim(),
              },
            ]
          : [],
      });
    }
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 p-2.5 text-sm outline-none focus:border-blue-700";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Full Name *
          </label>
          <input
            name="fullName"
            value={form.fullName}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Employee ID {employee ? "(Read-only)" : "(Auto if blank)"}
          </label>
          <input
            name="employeeId"
            value={form.employeeId}
            onChange={handleChange}
            disabled={Boolean(employee)}
            placeholder="e.g. EMP-101"
            className={`${inputClass} uppercase disabled:bg-gray-100`}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Email Address *
          </label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            disabled={Boolean(employee)}
            className={`${inputClass} disabled:bg-gray-100`}
          />
        </div>

        {!employee && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs font-medium text-gray-700">
                Temporary Password * (min 6 chars)
              </label>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({
                    ...prev,
                    password: generateTempStaffPassword(),
                  }));
                  setShowPassword(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-900 hover:underline"
              >
                <KeyRound size={11} />
                Generate
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                minLength={6}
                required
                placeholder="Enter or generate password"
                className={`${inputClass} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-700"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              A welcome email with login URL &amp; credentials will be sent to this email.
            </p>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Mobile Number *
          </label>
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Designation *
          </label>
          <input
            name="designation"
            value={form.designation}
            onChange={handleChange}
            required
            placeholder="e.g. Senior Cashier"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Department *
          </label>
          <select
            name="department"
            value={form.department}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="operations">Operations</option>
            <option value="cash_teller">Cash & Teller</option>
            <option value="loans">Loans</option>
            <option value="accounts">Accounts</option>
            <option value="audit_compliance">Audit & Compliance</option>
            <option value="administration">Administration</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            System Role *
          </label>
          <select
            name="role"
            value={form.role}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="employee">Employee</option>
            <option value="cashier">Cashier</option>
            <option value="auditor">Auditor</option>
            {isSuperAdmin && (
              <>
                <option value="branch_manager">Branch Manager</option>
                <option value="super_admin">Super Admin</option>
              </>
            )}
          </select>
        </div>

        {branches.length > 0 ? (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Branch *
              </label>
              <select
                name="branchCode"
                value={effectiveBranchCode}
                onChange={handleBranchSelect}
                required
                className={inputClass}
              >
                {!effectiveBranchCode && (
                  <option value="">Select branch...</option>
                )}
                {!hasCurrentBranchOption && (
                  <option value={effectiveBranchCode}>
                    {effectiveBranchCode}
                    {effectiveBranchName ? ` — ${effectiveBranchName}` : ""}
                  </option>
                )}
                {branches.map((b) => (
                  <option key={b._id} value={b.branchCode}>
                    {b.branchCode} — {b.branchName}
                    {b.isHeadOffice ? " (Head Office)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Branch Code
              </label>
              <input
                value={effectiveBranchCode}
                readOnly
                className={`${inputClass} bg-gray-50 font-mono uppercase text-gray-600`}
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Branch Code *
              </label>
              <input
                name="branchCode"
                value={effectiveBranchCode}
                onChange={handleChange}
                required
                placeholder="e.g. BR001"
                className={`${inputClass} uppercase`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Branch Name
              </label>
              <input
                name="branchName"
                value={effectiveBranchName}
                onChange={handleChange}
                placeholder="Branch name"
                className={inputClass}
              />
            </div>
          </>
        )}
      </div>

      {!employee && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t pt-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              ID Document Type
            </label>
            <input
              name="documentType"
              value={form.documentType}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Document Number
            </label>
            <input
              name="documentNumber"
              value={form.documentNumber}
              onChange={handleChange}
              placeholder="Optional"
              className={inputClass}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t pt-3">
        <input
          name="address.line1"
          value={form.address.line1}
          onChange={handleChange}
          placeholder="Address Line"
          className={inputClass}
        />
        <input
          name="address.city"
          value={form.address.city}
          onChange={handleChange}
          placeholder="City"
          className={inputClass}
        />
        <input
          name="address.pincode"
          value={form.address.pincode}
          onChange={handleChange}
          pattern="[0-9]{6}"
          maxLength={6}
          placeholder="6-digit PIN"
          className={inputClass}
        />
      </div>

      <div className="flex justify-end gap-3 border-t pt-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {loading
            ? "Saving..."
            : employee
              ? "Update Employee"
              : "Register Employee"}
        </button>
      </div>
    </form>
  );
}
