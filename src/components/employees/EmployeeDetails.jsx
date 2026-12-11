import { useState } from "react";
import api from "../../lib/api";
import usePermission from "../../hooks/usePermission";

export default function EmployeeDetails({ employee, onUpdated, onClose }) {
  const { can } = usePermission();
  const canManageStatus = can("employees.delete");

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  if (!employee) return null;

  const updateStatus = async (employmentStatus) => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(`/employees/${employee._id}/status`, {
        employmentStatus,
      });
      onUpdated?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update employee status"
      );
    } finally {
      setProcessing(false);
    }
  };

  const rows = [
    ["Employee ID", employee.employeeId],
    ["Full Name", employee.fullName],
    ["Email", employee.email],
    ["Phone", employee.phone],
    ["Designation", employee.designation],
    ["Department", employee.department?.replaceAll("_", " ")],
    ["Role", employee.role?.replaceAll("_", " ")],
    ["Branch", `${employee.branchName} (${employee.branchCode})`],
    ["Employment Status", employee.employmentStatus?.replaceAll("_", " ")],
    ["User Login Status", employee.user?.status || "-"],
    [
      "Joined On",
      employee.joiningDate
        ? new Date(employee.joiningDate).toLocaleDateString("en-IN")
        : "-",
    ],
    [
      "Address",
      [
        employee.address?.line1,
        employee.address?.city,
        employee.address?.state,
        employee.address?.pincode,
      ]
        .filter(Boolean)
        .join(", ") || "-",
    ],
  ];

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border bg-gray-50 p-4 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="border-b border-gray-200/70 pb-2">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="mt-0.5 font-medium capitalize text-gray-900">
              {value || "-"}
            </p>
          </div>
        ))}
      </div>

      {canManageStatus && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="text-xs font-medium text-gray-600 mr-2">
            Set Status:
          </span>
          {["active", "on_leave", "suspended", "inactive"].map((st) => (
            <button
              key={st}
              type="button"
              disabled={processing || employee.employmentStatus === st}
              onClick={() => updateStatus(st)}
              className={`rounded-lg border px-3 py-1.5 text-xs capitalize disabled:opacity-40 ${
                employee.employmentStatus === st
                  ? "bg-blue-900 text-white border-blue-900"
                  : "bg-white hover:bg-gray-50"
              }`}
            >
              {st.replaceAll("_", " ")}
            </button>
          ))}
        </div>
      )}

      {onClose && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
