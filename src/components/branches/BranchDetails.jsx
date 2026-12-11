import { useEffect, useState } from "react";
import api from "../../lib/api";
import usePermission from "../../hooks/usePermission";

const formatINR = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);

export default function BranchDetails({ branch, onUpdated, onClose }) {
  const { can } = usePermission();
  const canManageStatus = can("branches.delete");

  const [details, setDetails] = useState(branch);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setDetails(branch);
    if (!branch?._id) return;

    let cancelled = false;
    setLoadingRoster(true);
    api
      .get(`/branches/${branch._id}`)
      .then(({ data }) => {
        if (!cancelled && data?.data) {
          setDetails(data.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingRoster(false);
      });

    return () => {
      cancelled = true;
    };
  }, [branch]);

  if (!details) return null;

  const updateStatus = async (status) => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(`/branches/${details._id}/status`, {
        status,
      });
      const updated = { ...details, ...data.data };
      setDetails(updated);
      onUpdated?.(updated);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update branch status"
      );
    } finally {
      setProcessing(false);
    }
  };

  const rows = [
    ["Branch Code", details.branchCode],
    ["Branch Name", details.branchName],
    ["IFSC Code", details.ifscCode],
    ["MICR Code", details.micrCode || "-"],
    ["Branch Type", details.branchType?.replaceAll("_", " ")],
    ["Head Office", details.isHeadOffice ? "Yes" : "No"],
    ["Status", details.status],
    ["Cash Holding Limit", formatINR(details.cashLimitPaise)],
    ["Contact Phone", details.phone],
    ["Email", details.email],
    [
      "Branch Manager",
      details.manager?.name
        ? `${details.manager.name} (${details.manager.employeeId || details.manager.email})`
        : "Unassigned",
    ],
    ["Working Hours", details.workingHours || "-"],
    [
      "Opening Date",
      details.openingDate
        ? new Date(details.openingDate).toLocaleDateString("en-IN")
        : "-",
    ],
    [
      "Staff Strength",
      `${details.activeStaffCount ?? 0} Active / ${details.staffCount ?? 0} Total`,
    ],
    [
      "Address",
      [
        details.address?.line1,
        details.address?.city,
        details.address?.state,
        details.address?.pincode,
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
            <p className="mt-0.5 font-medium text-gray-900">{value || "-"}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-800">
            Assigned Staff Roster
          </h3>
          {loadingRoster && (
            <span className="text-xs text-gray-500">Loading...</span>
          )}
        </div>
        {!details.staff || details.staff.length === 0 ? (
          <p className="text-xs text-gray-500">
            No employees currently assigned to {details.branchCode}.
          </p>
        ) : (
          <div className="max-h-40 overflow-y-auto divide-y text-xs">
            {details.staff.map((emp) => (
              <div
                key={emp._id}
                className="flex items-center justify-between py-1.5"
              >
                <div>
                  <span className="font-medium text-gray-900">
                    {emp.fullName}
                  </span>{" "}
                  <span className="text-gray-500">({emp.employeeId})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-600">{emp.designation}</span>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 capitalize text-gray-700">
                    {emp.employmentStatus?.replaceAll("_", " ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {canManageStatus && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="text-xs font-medium text-gray-600 mr-2">
            Branch Status:
          </span>
          {["active", "inactive", "closed"].map((st) => (
            <button
              key={st}
              type="button"
              disabled={processing || details.status === st}
              onClick={() => updateStatus(st)}
              className={`rounded-lg border px-3 py-1.5 text-xs capitalize disabled:opacity-40 ${
                details.status === st
                  ? "bg-blue-900 text-white border-blue-900"
                  : "bg-white hover:bg-gray-50"
              }`}
            >
              {st}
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
