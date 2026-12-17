import { useCallback, useEffect, useState } from "react";
import { Edit3, Eye, Plus, RefreshCw, Search } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import EmployeeForm from "../components/employees/EmployeeForm";
import EmployeeDetails from "../components/employees/EmployeeDetails";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import SideDrawer from "../components/common/SideDrawer";
import StatusBadge from "../components/common/StatusBadge";

export default function Employees() {
  const { can } = usePermission();
  const toast = useToast();
  const canCreate = can("employees.create");
  const canUpdate = can("employees.update");
  const canViewBranches = can("branches.view");

  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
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
  const [message, setMessage] = useState("");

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

  useEffect(() => {
    if (!canViewBranches) return;
    let cancelled = false;

    api
      .get("/branches", { params: { status: "active", limit: 100 } })
      .then((res) => {
        if (!cancelled) setBranches(res.data?.data || []);
      })
      .catch(() => {
        if (!cancelled) setBranches([]);
      });

    return () => {
      cancelled = true;
    };
  }, [canViewBranches]);

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      setError("");
      setMessage("");
      if (formModal === "create") {
        const { data } = await api.post("/employees", payload);
        const msg = data?.message || "Employee registered successfully";
        setMessage(msg);
        toast.success(msg);
      } else {
        const { data } = await api.put(`/employees/${formModal._id}`, payload);
        const msg = data?.message || "Employee updated successfully";
        setMessage(msg);
        toast.success(msg);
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
    <div className="space-y-4">
      <PageHeader
        title="Employee & Staff Management"
        subtitle="Manage bank staff profiles, branch assignments, roles, and login access."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchEmployees(pagination.page)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>

            {canCreate && (
              <button
                type="button"
                onClick={() => setFormModal("create")}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus size={15} />
                Register Employee
              </button>
            )}
          </>
        }
      />

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
          {message}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-b border-slate-200 bg-slate-50/70 p-3.5">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={filters.search}
              onChange={(e) =>
                setFilters((p) => ({ ...p, search: e.target.value }))
              }
              placeholder="Search name, ID, email, phone..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs outline-none focus:border-blue-900"
            />
          </div>

          <select
            value={filters.department}
            onChange={(e) =>
              setFilters((p) => ({ ...p, department: e.target.value }))
            }
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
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
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="on_leave">On Leave</option>
          <option value="suspended">Suspended</option>
          <option value="inactive">Inactive</option>
        </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading employees...
          </div>
        ) : employees.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No employee records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Employee ID</th>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Designation / Dept</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Branch</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => (
                <tr key={emp._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-blue-900">
                    {emp.employeeId}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-slate-900">{emp.fullName}</p>
                    <p className="text-[11px] text-slate-500">{emp.email}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="text-slate-800">{emp.designation}</p>
                    <p className="text-[11px] capitalize text-slate-500">
                      {emp.department?.replaceAll("_", " ")}
                    </p>
                  </td>
                  <td className="px-4 py-2.5 capitalize text-slate-700">
                    {emp.role?.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                    {emp.branchCode}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={emp.employmentStatus} />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedEmployee(emp)}
                        className="rounded-md border border-slate-200 bg-white p-1.5 text-blue-900 hover:bg-blue-50"
                        title="View details"
                      >
                        <Eye size={14} />
                      </button>
                      {canUpdate && (
                        <button
                          type="button"
                          onClick={() => setFormModal(emp)}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit employee"
                        >
                          <Edit3 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        <Pagination
          embedded
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          label="employees"
          disabled={loading}
          onPageChange={fetchEmployees}
        />
      </div>

      {formModal && (
        <SideDrawer
          variant="drawer"
          maxWidth="max-w-2xl"
          title={
            formModal === "create" ? "Register New Employee" : "Edit Employee"
          }
          onClose={() => setFormModal(null)}
        >
          <EmployeeForm
            key={formModal === "create" ? "create" : formModal?._id || "edit"}
            employee={formModal === "create" ? null : formModal}
            branches={branches}
            loading={saving}
            onCancel={() => setFormModal(null)}
            onSubmit={handleSave}
          />
        </SideDrawer>
      )}

      {selectedEmployee && (
        <SideDrawer
          variant="drawer"
          maxWidth="max-w-2xl"
          title="Employee Profile"
          subtitle={selectedEmployee.employeeId}
          onClose={() => setSelectedEmployee(null)}
        >
          <EmployeeDetails
            employee={selectedEmployee}
            onUpdated={(updated) => {
              setSelectedEmployee(updated);
              fetchEmployees(pagination.page);
            }}
            onClose={() => setSelectedEmployee(null)}
          />
        </SideDrawer>
      )}
    </div>
  );
}
