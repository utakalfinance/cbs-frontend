import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";

import api from "../lib/api";

import CustomerTable from "../components/customers/CustomerTable";
import CustomerForm from "../components/customers/CustomerForm";
import CustomerDetails from "../components/customers/CustomerDetails";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import SideDrawer from "../components/common/SideDrawer";

import usePermission from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

export default function Customers() {
  const { user } = useAuth();
  const { can } = usePermission();
  const toast = useToast();

  const [customers, setCustomers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [kycStatus, setKycStatus] = useState("");
  const [riskCategory, setRiskCategory] = useState("");
  const [homeBranch, setHomeBranch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [message, setMessage] = useState("");

  const [modal, setModal] = useState(null);
  const [detailTab, setDetailTab] = useState("profile");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivateReason, setDeactivateReason] = useState("");

  const canCreate = can("customers.create");
  const canUpdate = can("customers.update");
  const canDeactivate = can("customers.delete");
  const canVerifyKyc = can("customers.kyc_verify");
  const canManagePortal = can("customers.portal_manage");
  const canViewAllBranches = can("customers.view_all_branches");
  const canViewBranches = can("branches.view");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!canViewBranches) return;
    api
      .get("/branches", { params: { status: "active", limit: 100 } })
      .then((res) => setBranches(res.data?.data || []))
      .catch(() => setBranches([]));
  }, [canViewBranches]);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/customers", {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
          kycStatus: kycStatus || undefined,
          riskCategory: riskCategory || undefined,
          homeBranch: homeBranch || undefined,
        },
      });

      setCustomers(response.data.data);
      setSummary(response.data.summary || {});
      setPagination(response.data.pagination);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, kycStatus, riskCategory, homeBranch]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await api.get("/customers", {
          params: {
            page,
            limit: 10,
            search: search || undefined,
            status: status || undefined,
            kycStatus: kycStatus || undefined,
            riskCategory: riskCategory || undefined,
            homeBranch: homeBranch || undefined,
          },
        });
        if (!cancelled) {
          setError("");
          setCustomers(response.data.data);
          setSummary(response.data.summary || {});
          setPagination(response.data.pagination);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load customers.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [page, search, status, kycStatus, riskCategory, homeBranch]);

  const handleCreate = async (form) => {
    setSaving(true);
    setModalError("");

    try {
      const { data } = await api.post("/customers", form);

      setModal(null);
      const msg = data.message || "Customer onboarded successfully.";
      setMessage(msg);
      toast.success(msg);
      setPage(1);
      await fetchCustomers();
      window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
    } catch (err) {
      setModalError(
        err.response?.data?.message ||
        "Unable to create customer."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (form) => {
    setSaving(true);
    setModalError("");

    try {
      const { data } = await api.put(
        `/customers/${selectedCustomer._id}`,
        form
      );

      setModal(null);
      setSelectedCustomer(null);
      const msg = data.message || "Customer updated successfully.";
      setMessage(msg);
      toast.success(msg);
      await fetchCustomers();
    } catch (err) {
      setModalError(
        err.response?.data?.message ||
        "Unable to update customer."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeactivate = async (e) => {
    e.preventDefault();
    if (!deactivateTarget) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data } = await api.patch(
        `/customers/${deactivateTarget._id}/deactivate`,
        { reason: deactivateReason.trim() || "Deactivated by administrator" }
      );

      setDeactivateTarget(null);
      setDeactivateReason("");
      const msg = data.message || "Customer deactivated successfully.";
      setMessage(msg);
      toast.success(msg);
      await fetchCustomers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to deactivate customer."
      );
      setDeactivateTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const openModal = (type, customer = null, tab = "profile") => {
    setSelectedCustomer(customer);
    setDetailTab(tab);
    setError("");
    setModalError("");
    setMessage("");
    setModal(type);
  };

  const hasActiveFilters = Boolean(
    searchInput || status || kycStatus || riskCategory || homeBranch
  );

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setKycStatus("");
    setRiskCategory("");
    setHomeBranch("");
    setPage(1);
  };

  const summaryCards = [
    {
      key: "all",
      label: "Total CIFs",
      value: summary.total ?? pagination.total ?? 0,
      hint: `${summary.kycVerified ?? 0} KYC verified`,
      icon: Users,
      iconClass: "bg-blue-50 text-blue-900",
      active: !status && !kycStatus && !riskCategory,
      onClick: () => {
        setStatus("");
        setKycStatus("");
        setRiskCategory("");
        setPage(1);
      },
    },
    {
      key: "active",
      label: "Active Customers",
      value: summary.active ?? 0,
      hint: "Approved operational CIFs",
      icon: CheckCircle2,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: status === "active" && !kycStatus && !riskCategory,
      onClick: () => {
        setStatus((prev) => (prev === "active" ? "" : "active"));
        setKycStatus("");
        setRiskCategory("");
        setPage(1);
      },
    },
    {
      key: "kyc_pending",
      label: "Pending KYC",
      value: summary.kycPending ?? 0,
      hint: `${summary.pendingApproval ?? 0} awaiting CIF approval`,
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: kycStatus === "pending",
      onClick: () => {
        setKycStatus((prev) => (prev === "pending" ? "" : "pending"));
        setStatus("");
        setRiskCategory("");
        setPage(1);
      },
    },
    {
      key: "high_risk",
      label: "High Risk (AML)",
      value: summary.highRisk ?? 0,
      hint: `${summary.kycRejected ?? 0} KYC rejected`,
      icon: ShieldAlert,
      iconClass: "bg-red-50 text-red-700",
      active: riskCategory === "high",
      onClick: () => {
        setRiskCategory((prev) => (prev === "high" ? "" : "high"));
        setStatus("");
        setKycStatus("");
        setPage(1);
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Management (CIF)"
        subtitle="Onboard, verify KYC, approve, and manage customer profiles."
        actions={
          canCreate && (
            <button
              type="button"
              onClick={() => openModal("create")}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
            >
              <Plus size={15} />
              Onboard Customer
            </button>
          )
        }
      />

      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map(
          ({ key, label, value, hint, icon: Icon, iconClass, active, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              className={`text-left rounded-lg border bg-white p-4 transition ${
                active
                  ? "border-blue-900 ring-1 ring-blue-900/15"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {label}
                </p>
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-md ${iconClass}`}
                >
                  <Icon size={15} />
                </div>
              </div>
              <p className="mt-1.5 font-mono text-[22px] font-semibold tabular-nums text-slate-900">
                {value}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
            </button>
          )
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap gap-2.5 p-3.5 border-b border-slate-200 bg-slate-50/70">
          <div className="relative flex-1 min-w-56">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, phone or customer ID..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Lifecycle</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="active">Active</option>
            <option value="dormant">Dormant</option>
            <option value="frozen">Frozen</option>
            <option value="inactive">Inactive</option>
            <option value="deceased">Deceased</option>
            <option value="closed">Closed</option>
          </select>

          <select
            value={kycStatus}
            onChange={(e) => {
              setKycStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All KYC</option>
            <option value="pending">KYC Pending</option>
            <option value="verified">KYC Verified</option>
            <option value="rejected">KYC Rejected</option>
          </select>

          <select
            value={riskCategory}
            onChange={(e) => {
              setRiskCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Risk</option>
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
          </select>

          {canViewAllBranches && branches.length > 0 && (
            <select
              value={homeBranch}
              onChange={(e) => {
                setHomeBranch(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.branchCode} - {b.branchName}
                </option>
              ))}
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <X size={15} />
              Clear
            </button>
          )}

          <button
            onClick={fetchCustomers}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            Loading customers...
          </div>
        ) : (
          <CustomerTable
            customers={customers}
            onView={(customer) => openModal("view", customer, "profile")}
            onOpenTab={(customer, tab) => openModal("view", customer, tab)}
            onEdit={(customer) => openModal("edit", customer)}
            onDeactivate={(customer) => {
              setDeactivateTarget(customer);
              setDeactivateReason("");
            }}
            canUpdate={canUpdate}
            canDeactivate={canDeactivate}
            canVerifyKyc={canVerifyKyc}
            canManagePortal={canManagePortal}
          />
        )}

        <Pagination
          embedded
          page={pagination.page ?? page}
          totalPages={pagination.totalPages ?? 1}
          total={pagination.total ?? 0}
          label="CIFs"
          disabled={loading}
          onPageChange={(next) => setPage(next)}
        />
      </div>

      {modal && (
        <SideDrawer
          variant="drawer"
          maxWidth={modal === "view" ? "max-w-4xl" : "max-w-3xl"}
          title={
            modal === "create"
              ? "Onboard New Customer (CIF)"
              : modal === "edit"
                ? "Edit Customer Profile"
                : detailTab === "kyc"
                  ? "KYC Verification & Documents"
                  : detailTab === "portal"
                    ? "NetBanking Portal Credentials"
                    : "Customer 360° Profile"
          }
          subtitle={
            modal === "create"
              ? "Capture classification, personal details, address, and RBI OVD documentation."
              : modal === "edit"
                ? `Updating profile for ${selectedCustomer?.fullName || "customer"}${selectedCustomer?.customerCode ? ` (${selectedCustomer.customerCode})` : ""}`
                : `${selectedCustomer?.fullName || "Customer"}${selectedCustomer?.customerCode ? ` • ${selectedCustomer.customerCode}` : ""}`
          }
          onClose={() => {
            setModal(null);
            setSelectedCustomer(null);
            setDetailTab("profile");
            setModalError("");
          }}
        >
          {modal === "view" ? (
            <CustomerDetails
              customer={selectedCustomer}
              branches={branches}
              initialTab={detailTab}
              onUpdated={(updated) => {
                setSelectedCustomer(updated);
                fetchCustomers();
                window.dispatchEvent(new Event("cbs:pending-approvals-updated"));
              }}
              onClose={() => setModal(null)}
            />
          ) : (
            <CustomerForm
              key={modal === "edit" ? selectedCustomer?._id || "edit" : "create"}
              customer={modal === "edit" ? selectedCustomer : null}
              branches={branches}
              canPickBranch={canViewAllBranches}
              userBranchCode={user?.branchCode || ""}
              serverError={modalError}
              onSubmit={modal === "edit" ? handleUpdate : handleCreate}
              onCancel={() => {
                setModal(null);
                setModalError("");
              }}
              loading={saving}
            />
          )}
        </SideDrawer>
      )}

      {deactivateTarget && (
        <SideDrawer
          variant="center"
          title={`Deactivate ${deactivateTarget.fullName}`}
          maxWidth="max-w-md"
          onClose={() => setDeactivateTarget(null)}
        >
          <form onSubmit={handleConfirmDeactivate} className="space-y-4">
            <p className="text-sm text-gray-600">
              Deactivating CIF <strong>{deactivateTarget.customerCode}</strong> will also disable NetBanking portal access. Customers with active accounts, term deposits, or loans cannot be deactivated.
            </p>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Deactivation Reason *
              </label>
              <input
                required
                minLength={5}
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                placeholder="e.g. Customer requested profile closure"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? "Deactivating..." : "Confirm Deactivate"}
              </button>
            </div>
          </form>
        </SideDrawer>
      )}
    </div>
  );
}
