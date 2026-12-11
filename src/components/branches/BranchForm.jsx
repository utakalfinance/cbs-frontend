import { useEffect, useState } from "react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

const initialForm = {
  branchCode: "",
  branchName: "",
  ifscCode: "",
  micrCode: "",
  branchType: "urban",
  isHeadOffice: false,
  phone: "",
  email: "",
  manager: "",
  openingDate: new Date().toISOString().slice(0, 10),
  workingHours: "09:30 AM - 04:30 PM (Mon-Sat)",
  cashLimit: "5000000",
  address: {
    line1: "",
    city: "",
    state: "",
    pincode: "",
  },
};

export default function BranchForm({ branch, onSubmit, onCancel, loading }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const isEdit = Boolean(branch);
  const lockAdminFields = isEdit && !isSuperAdmin;

  const [form, setForm] = useState(initialForm);
  const [managerOptions, setManagerOptions] = useState([]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    let cancelled = false;
    api
      .get("/employees", {
        params: { role: "branch_manager", employmentStatus: "active", limit: 50 },
      })
      .then(({ data }) => {
        if (!cancelled) {
          setManagerOptions(data.data || []);
        }
      })
      .catch(() => {
        if (!cancelled) setManagerOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin]);

  useEffect(() => {
    if (branch) {
      setForm({
        ...initialForm,
        branchCode: branch.branchCode || "",
        branchName: branch.branchName || "",
        ifscCode: branch.ifscCode || "",
        micrCode: branch.micrCode || "",
        branchType: branch.branchType || "urban",
        isHeadOffice: Boolean(branch.isHeadOffice),
        phone: branch.phone || "",
        email: branch.email || "",
        manager: branch.manager?._id || branch.manager || "",
        openingDate: branch.openingDate ? branch.openingDate.slice(0, 10) : "",
        workingHours:
          branch.workingHours || "09:30 AM - 04:30 PM (Mon-Sat)",
        cashLimit:
          branch.cashLimitPaise !== undefined && branch.cashLimitPaise !== null
            ? String(branch.cashLimitPaise / 100)
            : "5000000",
        address: {
          ...initialForm.address,
          ...(branch.address || {}),
        },
      });
    } else {
      setForm(initialForm);
    }
  }, [branch]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith("address.")) {
      const field = name.split(".")[1];
      setForm((prev) => ({
        ...prev,
        address: { ...prev.address, [field]: value },
      }));
    } else if (type === "checkbox") {
      setForm((prev) => ({
        ...prev,
        [name]: checked,
        ...(name === "isHeadOffice" && checked ? { branchType: "head_office" } : {}),
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (lockAdminFields) {
      onSubmit({
        branchName: form.branchName,
        phone: form.phone,
        email: form.email,
        workingHours: form.workingHours,
        openingDate: form.openingDate || undefined,
        address: form.address,
      });
      return;
    }

    onSubmit({
      branchCode: form.branchCode,
      branchName: form.branchName,
      ifscCode: form.ifscCode,
      micrCode: form.micrCode || undefined,
      branchType: form.branchType,
      isHeadOffice: form.isHeadOffice,
      phone: form.phone,
      email: form.email,
      manager: form.manager || null,
      openingDate: form.openingDate || undefined,
      workingHours: form.workingHours,
      cashLimit: form.cashLimit === "" ? 0 : form.cashLimit,
      address: form.address,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Branch Code *
          </label>
          <input
            name="branchCode"
            value={form.branchCode}
            onChange={handleChange}
            required
            disabled={lockAdminFields}
            placeholder="e.g. MAIN or DEL01"
            className="w-full rounded-lg border px-3 py-2 text-sm uppercase disabled:bg-gray-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Branch Name *
          </label>
          <input
            name="branchName"
            value={form.branchName}
            onChange={handleChange}
            required
            placeholder="e.g. Connaught Place Branch"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            IFSC Code *
          </label>
          <input
            name="ifscCode"
            value={form.ifscCode}
            onChange={handleChange}
            required
            disabled={lockAdminFields}
            placeholder="NIDH0000001"
            className="w-full rounded-lg border px-3 py-2 text-sm uppercase disabled:bg-gray-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            MICR Code (9 digits)
          </label>
          <input
            name="micrCode"
            value={form.micrCode}
            onChange={handleChange}
            disabled={lockAdminFields}
            placeholder="110002001"
            maxLength={9}
            className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Branch Type *
          </label>
          <select
            name="branchType"
            value={form.branchType}
            onChange={handleChange}
            disabled={lockAdminFields}
            className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
          >
            <option value="head_office">Head Office</option>
            <option value="regional">Regional Office</option>
            <option value="urban">Urban Branch</option>
            <option value="semi_urban">Semi-Urban Branch</option>
            <option value="rural">Rural Branch</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Cash Holding Limit (INR)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            name="cashLimit"
            value={form.cashLimit}
            onChange={handleChange}
            disabled={lockAdminFields}
            className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Contact Phone *
          </label>
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            required
            placeholder="10-digit mobile number"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Branch Email *
          </label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            placeholder="branch@nidhibank.com"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Assigned Branch Manager
          </label>
          <select
            name="manager"
            value={form.manager}
            onChange={handleChange}
            disabled={lockAdminFields}
            className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
          >
            <option value="">-- Unassigned --</option>
            {managerOptions.map((emp) => {
              const userId = emp.user?._id || emp.user;
              if (!userId) return null;
              return (
                <option key={emp._id} value={userId}>
                  {emp.fullName} ({emp.employeeId})
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Opening Date
          </label>
          <input
            type="date"
            name="openingDate"
            value={form.openingDate}
            onChange={handleChange}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Working Hours
          </label>
          <input
            name="workingHours"
            value={form.workingHours}
            onChange={handleChange}
            placeholder="09:30 AM - 04:30 PM (Mon-Sat)"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
      </div>

      {isSuperAdmin && (
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            name="isHeadOffice"
            checked={form.isHeadOffice}
            onChange={handleChange}
            className="rounded border-gray-300"
          />
          Designate as Bank Head Office
        </label>
      )}

      <div className="border-t pt-3">
        <p className="text-xs font-semibold text-gray-700 mb-2">
          Branch Address *
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            name="address.line1"
            value={form.address.line1}
            onChange={handleChange}
            required
            placeholder="Street / Building Address *"
            className="sm:col-span-2 rounded-lg border px-3 py-2 text-sm"
          />
          <input
            name="address.city"
            value={form.address.city}
            onChange={handleChange}
            required
            placeholder="City *"
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            name="address.state"
            value={form.address.state}
            onChange={handleChange}
            required
            placeholder="State *"
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            name="address.pincode"
            value={form.address.pincode}
            onChange={handleChange}
            required
            maxLength={6}
            placeholder="6-digit PIN Code *"
            className="rounded-lg border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {loading ? "Saving..." : isEdit ? "Update Branch" : "Create Branch"}
        </button>
      </div>
    </form>
  );
}
