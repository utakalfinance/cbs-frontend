import { useCallback, useEffect, useState } from "react";
import { Edit3, Eye, Plus, RefreshCw, Search, X } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import BranchForm from "../components/branches/BranchForm";
import BranchDetails from "../components/branches/BranchDetails";
import { BRANCH_STATUS_STYLES as statusStyles } from "../utils/statusStyles";

export default function Branches() {
  const { user } = useAuth();
  const { can } = usePermission();
  const canCreate = can("branches.create");
  const canUpdate = can("branches.update");
  const isSuperAdmin = user?.role === "super_admin";

  const [branches, setBranches] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0,
  });
  const [filters, setFilters] = useState({
    search: "",
    branchType: "",
    status: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formModal, setFormModal] = useState(null); // null | "create" | branch
  const [selectedBranch, setSelectedBranch] = useState(null);

  const fetchBranches = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError("");
        const { data } = await api.get("/branches", {
          params: {
            page,
            limit: 10,
            search: filters.search,
            branchType: filters.branchType,
            status: filters.status,
          },
        });
        setBranches(data.data || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load branches");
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
        const { data } = await api.get("/branches", {
          params: {
            page: 1,
            limit: 10,
            search: filters.search,
            branchType: filters.branchType,
            status: filters.status,
          },
        });
        if (!cancelled) {
          setError("");
          setBranches(data.data || []);
          setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load branches");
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
        await api.post("/branches", payload);
      } else {
        await api.put(`/branches/${formModal._id}`, payload);
      }
      setFormModal(null);
      fetchBranches(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save branch");
    } finally {
      setSaving(false);
    }
  };

  const canEditBranch = (branch) => {
    if (!canUpdate) return false;
    if (isSuperAdmin) return true;
    return !user?.branchCode || branch.branchCode === user.branchCode;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Branch Management
          </h1>
          <p className="text-sm text-gray-500">
            Configure bank branches, IFSC/MICR codes, cash limits, and branch heads.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchBranches(pagination.page)}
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
              Add Branch
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-xl border bg-white p-4">
        <div className="relative md:col-span-2">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, search: e.target.value }))
            }
            placeholder="Search by branch code, name, IFSC, or city..."
            className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={filters.branchType}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, branchType: e.target.value }))
          }
          className="rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">All Branch Types</option>
          <option value="head_office">Head Office</option>
          <option value="regional">Regional Office</option>
          <option value="urban">Urban</option>
          <option value="semi_urban">Semi-Urban</option>
          <option value="rural">Rural</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, status: e.target.value }))
          }
          className="rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading branches...
          </div>
        ) : branches.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No branches found.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Branch Code</th>
                <th className="px-4 py-3">Branch Name</th>
                <th className="px-4 py-3">IFSC</th>
                <th className="px-4 py-3">City / State</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {branches.map((branch) => (
                <tr key={branch._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono font-medium text-blue-900">
                    {branch.branchCode}
                    {branch.isHeadOffice && (
                      <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-blue-800">
                        HO
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">
                      {branch.branchName}
                    </p>
                    <p className="text-xs text-gray-500">{branch.email}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {branch.ifscCode}
                  </td>
                  <td className="px-4 py-3">
                    {branch.address?.city}, {branch.address?.state}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {branch.branchType?.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">
                    {branch.activeStaffCount ?? 0} / {branch.staffCount ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        statusStyles[branch.status] ||
                        "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {branch.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setSelectedBranch(branch)}
                        className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50"
                        title="View branch details"
                      >
                        <Eye size={16} />
                      </button>
                      {canEditBranch(branch) && (
                        <button
                          onClick={() => setFormModal(branch)}
                          className="rounded-lg p-1.5 text-gray-700 hover:bg-gray-100"
                          title="Edit branch"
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

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>
            Page {pagination.page} of {pagination.pages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => fetchBranches(pagination.page - 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.pages}
              onClick={() => fetchBranches(pagination.page + 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {formModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl my-8">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">
                {formModal === "create" ? "Add New Branch" : "Edit Branch"}
              </h2>
              <button
                onClick={() => setFormModal(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <BranchForm
              key={formModal === "create" ? "create" : formModal?._id || "edit"}
              branch={formModal === "create" ? null : formModal}
              loading={saving}
              onCancel={() => setFormModal(null)}
              onSubmit={handleSave}
            />
          </div>
        </div>
      )}

      {selectedBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl my-8">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">Branch Profile</h2>
              <button
                onClick={() => setSelectedBranch(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <BranchDetails
              key={selectedBranch?._id}
              branch={selectedBranch}
              onUpdated={(updated) => {
                setSelectedBranch(updated);
                fetchBranches(pagination.page);
              }}
              onClose={() => setSelectedBranch(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
