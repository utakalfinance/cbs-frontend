import { useCallback, useEffect, useState } from "react";
import { Edit3, Eye, Plus, RefreshCw, Search, X } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import EmployeeForm from "../components/employees/EmployeeForm";
import EmployeeDetails from "../components/employees/EmployeeDetails";
import { EMPLOYEE_STATUS_STYLES as statusStyles } from "../utils/statusStyles";

export default function Employees() {
  const { can } = usePermission();
  const canCreate = can("employees.create");
  const canUpdate = can("employees.update");

  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [filters, setFilters] = useState({
    search: "",
    department: "",
    employmentStatus: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formModal, setFormModal] = useState(null); // null | "create" | employee
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const fetchEmployees = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError("");
        const { data } = await api.get("/employees", {
          params: {
            page,
            limit: 10,
            search: filters.search,
            department: filters.department,
            employmentStatus: filters.employmentStatus,
          },
        });
        setEmployees(data.data || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load employees");
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get("/employees", {
          params: {
            page: 1,
            limit: 10,
            search: filters.search,
            department: filters.department,
            employmentStatus: filters.employmentStatus,
          },
        });
        if (!cancelled) {
          setError("");
          setEmployees(data.data || []);
          setPagination(
            data.pagination || { page: 1, totalPages: 1, total: 0 }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load employees");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filters]);

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      setError("");
      if (formModal === "create") {
        await api.post("/employees", payload);
      } else {
        await api.put(`/employees/${formModal._id}`, payload);
      }
      setFormModal(null);
      fetchEmployees(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save employee");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Employee & Staff Management
          </h1>
          <p className="text-sm text-gray-500">
            Manage bank staff profiles, branch assignments, roles, and login access.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchEmployees(pagination.page)}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canCreate && (
            <button
              onClick={() => setFormModal("create")}
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus size={16} />
              Register Employee
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border bg-white p-4">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-3 text-gray-400"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            placeholder="Search name, ID, email, phone..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={filters.department}
          onChange={(e) =>
            setFilters((p) => ({ ...p, department: e.target.value }))
          }
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">All Departments</option>
          <option value="operations">Operations</option>
          <option value="cash_teller">Cash & Teller</option>
          <option value="loans">Loans</option>
          <option value="accounts">Accounts</option>
          <option value="audit_compliance">Audit & Compliance</option>
          <option value="administration">Administration</option>
        </select>

        <select
          value={filters.employmentStatus}
          onChange={(e) =>
            setFilters((p) => ({ ...p, employmentStatus: e.target.value }))
          }
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="on_leave">On Leave</option>
          <option value="suspended">Suspended</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading employees...
          </div>
        ) : employees.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No employee records found.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Designation / Dept</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employees.map((emp) => (
                <tr key={emp._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {emp.employeeId}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{emp.fullName}</p>
                    <p className="text-xs text-gray-500">{emp.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{emp.designation}</p>
                    <p className="text-xs capitalize text-gray-500">
                      {emp.department?.replaceAll("_", " ")}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {emp.role?.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-3">{emp.branchCode}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                        statusStyles[emp.employmentStatus] || ""
                      }`}
                    >
                      {emp.employmentStatus?.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button
                        onClick={() => setSelectedEmployee(emp)}
                        className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50"
                        title="View details"
                      >
                        <Eye size={16} />
                      </button>
                      {canUpdate && (
                        <button
                          onClick={() => setFormModal(emp)}
                          className="rounded-lg p-1.5 text-gray-700 hover:bg-gray-100"
                          title="Edit employee"
                        >
                          <Edit3 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => fetchEmployees(pagination.page - 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchEmployees(pagination.page + 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {formModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">
                {formModal === "create"
                  ? "Register New Employee"
                  : "Edit Employee"}
              </h2>
              <button
                onClick={() => setFormModal(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <EmployeeForm
              key={formModal === "create" ? "create" : formModal?._id || "edit"}
              employee={formModal === "create" ? null : formModal}
              loading={saving}
              onCancel={() => setFormModal(null)}
              onSubmit={handleSave}
            />
          </div>
        </div>
      )}

      {selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">Employee Profile</h2>
              <button
                onClick={() => setSelectedEmployee(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <EmployeeDetails
              employee={selectedEmployee}
              onUpdated={(updated) => {
                setSelectedEmployee(updated);
                fetchEmployees(pagination.page);
              }}
              onClose={() => setSelectedEmployee(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
