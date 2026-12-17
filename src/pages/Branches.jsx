import { useCallback, useEffect, useState } from "react";
import { Edit3, Eye, Plus, RefreshCw, Search } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import BranchForm from "../components/branches/BranchForm";
import BranchDetails from "../components/branches/BranchDetails";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import SideDrawer from "../components/common/SideDrawer";
import StatusBadge from "../components/common/StatusBadge";

export default function Branches() {
  const { user } = useAuth();
  const { can } = usePermission();
  const toast = useToast();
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
        toast.success("Branch created successfully.");
      } else {
        await api.put(`/branches/${formModal._id}`, payload);
        toast.success("Branch updated successfully.");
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
    <div className="space-y-4">
      <PageHeader
        title="Branch Management"
        subtitle="Configure bank branches, IFSC/MICR codes, cash limits, and branch heads."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchBranches(pagination.page)}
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
                Add Branch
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

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 border-b border-slate-200 bg-slate-50/70 p-3.5">
          <div className="relative md:col-span-2">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              placeholder="Search by branch code, name, IFSC, or city..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs outline-none focus:border-blue-900"
            />
          </div>

          <select
            value={filters.branchType}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, branchType: e.target.value }))
            }
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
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
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading branches...
          </div>
        ) : branches.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No branches found.
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Branch Code</th>
                <th className="px-4 py-2.5">Branch Name</th>
                <th className="px-4 py-2.5">IFSC</th>
                <th className="px-4 py-2.5">City / State</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5 text-right">Staff</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {branches.map((branch) => (
                <tr key={branch._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-blue-900">
                    {branch.branchCode}
                    {branch.isHeadOffice && (
                      <span className="ml-2 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-blue-900">
                        HO
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-slate-900">
                      {branch.branchName}
                    </p>
                    <p className="text-[11px] text-slate-500">{branch.email}</p>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                    {branch.ifscCode}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {branch.address?.city}, {branch.address?.state}
                  </td>
                  <td className="px-4 py-2.5 capitalize text-slate-700">
                    {branch.branchType?.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {branch.activeStaffCount ?? 0} / {branch.staffCount ?? 0}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={branch.status} />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedBranch(branch)}
                        className="rounded-md border border-slate-200 bg-white p-1.5 text-blue-900 hover:bg-blue-50"
                        title="View branch details"
                      >
                        <Eye size={14} />
                      </button>
                      {canEditBranch(branch) && (
                        <button
                          type="button"
                          onClick={() => setFormModal(branch)}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit branch"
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
          pages={pagination.pages}
          total={pagination.total}
          label="branches"
          disabled={loading}
          onPageChange={fetchBranches}
        />
      </div>

      {formModal && (
        <SideDrawer
          variant="drawer"
          maxWidth="max-w-2xl"
          title={formModal === "create" ? "Add New Branch" : "Edit Branch"}
          onClose={() => setFormModal(null)}
        >
          <BranchForm
            key={formModal === "create" ? "create" : formModal?._id || "edit"}
            branch={formModal === "create" ? null : formModal}
            loading={saving}
            onCancel={() => setFormModal(null)}
            onSubmit={handleSave}
          />
        </SideDrawer>
      )}

      {selectedBranch && (
        <SideDrawer
          variant="drawer"
          maxWidth="max-w-2xl"
          title="Branch Profile"
          subtitle={selectedBranch.branchCode}
          onClose={() => setSelectedBranch(null)}
        >
          <BranchDetails
            key={selectedBranch?._id}
            branch={selectedBranch}
            onUpdated={(updated) => {
              setSelectedBranch(updated);
              fetchBranches(pagination.page);
            }}
            onClose={() => setSelectedBranch(null)}
          />
        </SideDrawer>
      )}
    </div>
  );
}
