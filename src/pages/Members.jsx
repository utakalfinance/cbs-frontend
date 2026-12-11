import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";

import api from "../lib/api";
import SideDrawer from "../components/common/SideDrawer";
import usePermission from "../hooks/usePermission";

const STATUS_BADGES = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  inactive: "bg-slate-100 text-slate-600 border-slate-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
};

const SYNC_BADGES = {
  synced: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending_sync: "bg-amber-50 text-amber-700 border-amber-200",
  ineligible: "bg-slate-100 text-slate-600 border-slate-200",
};

const KYC_BADGES = {
  verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

const EMAIL_BADGES = {
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  pending: "bg-slate-100 text-slate-600 border-slate-200",
  failed: "bg-red-50 text-red-700 border-red-200",
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
};

const WEBSITE_BASE_URL = (import.meta.env.VITE_WEBSITE_URL || "").replace(
  /\/$/,
  ""
);

const isSafeUrl = (url) =>
  typeof url === "string" &&
  /^(https?:\/\/|\/)/i.test(url.trim());

const resolveDocUrl = (url) => {
  const clean = String(url || "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.startsWith("/") && WEBSITE_BASE_URL) {
    return `${WEBSITE_BASE_URL}${clean}`;
  }
  return clean;
};

const formatBoolean = (val) => {
  if (val === true) return "Yes";
  if (val === false) return "No";
  return "—";
};

const KNOWN_MEMBER_KEYS = new Set([
  "_id",
  "__v",
  "memberId",
  "applicationId",
  "applicationRefId",
  "userId",
  "name",
  "email",
  "mobile",
  "membershipType",
  "role",
  "branch",
  "introducer",
  "empId",
  "membershipAmount",
  "numberOfShares",
  "shareValue",
  "processingFee",
  "totalContribution",
  "status",
  "joiningDate",
  "credentialsEmailStatus",
  "personalDetails",
  "contactDetails",
  "addressDetails",
  "nomineeDetails",
  "membershipDetails",
  "documentDetails",
  "paymentDetails",
  "applicationDetails",
  "createdAt",
  "updatedAt",
  "paidAmount",
  "syncState",
  "eligibleForSync",
  "syncErrorReason",
  "cbsCustomer",
]);

function InfoField({ label, value }) {
  const display =
    value === 0 ? "0" : value === false ? "No" : value ? String(value) : "—";
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 text-sm text-gray-900 wrap-break-word">{display}</p>
    </div>
  );
}

export default function Members() {
  const { can } = usePermission();
  const canSync = can("members.sync");

  const [members, setMembers] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({});
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [syncStatus, setSyncStatus] = useState("");
  const [credentialsEmailStatus, setCredentialsEmailStatus] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingMemberId, setSyncingMemberId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedMember, setSelectedMember] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/members", {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
          syncStatus: syncStatus || undefined,
          credentialsEmailStatus: credentialsEmailStatus || undefined,
        },
      });
      setMembers(response.data?.data || []);
      setSummary(response.data?.summary || {});
      setPagination(response.data?.pagination || {});
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load website members."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, syncStatus, credentialsEmailStatus]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleSyncAll = async () => {
    setSyncingAll(true);
    setError("");
    setMessage("");
    try {
      const { data } = await api.post("/members/sync");
      setMessage(data?.message || "Website member sync completed.");
      await fetchMembers();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to run member sync."
      );
    } finally {
      setSyncingAll(false);
    }
  };

  const handleViewMember = async (member) => {
    setSelectedMember(member);
    const targetId = member?._id || member?.memberId;
    if (!targetId) return;
    setLoadingDetail(true);
    try {
      const { data } = await api.get(`/members/${targetId}`);
      if (data?.data) {
        setSelectedMember(data.data);
      }
    } catch {
      // Keep row data if detail refresh fails
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSyncSingle = async (member) => {
    const targetId = member?._id || member?.memberId;
    if (!targetId) return;

    setSyncingMemberId(String(targetId));
    setError("");
    setMessage("");
    try {
      const { data } = await api.post(`/members/${targetId}/sync`);
      setMessage(data?.message || "Member synced to CBS.");
      await fetchMembers();
      if (selectedMember && selectedMember._id === member._id) {
        const refreshed = await api.get(`/members/${targetId}`);
        setSelectedMember(refreshed.data?.data || null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to sync this member to CBS."
      );
    } finally {
      setSyncingMemberId("");
    }
  };

  const hasActiveFilters = Boolean(
    searchInput || status || syncStatus || credentialsEmailStatus
  );

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setSyncStatus("");
    setCredentialsEmailStatus("");
    setPage(1);
  };

  const summaryCards = [
    {
      key: "all",
      label: "Website Members",
      value: summary.total ?? 0,
      hint: `${summary.active ?? 0} active on website`,
      icon: Users,
      iconClass: "bg-blue-50 text-blue-900",
      active: !status && !syncStatus && !credentialsEmailStatus,
      onClick: () => {
        setStatus("");
        setSyncStatus("");
        setCredentialsEmailStatus("");
        setPage(1);
      },
    },
    {
      key: "synced",
      label: "Synced to CBS",
      value: summary.synced ?? 0,
      hint: `${summary.kycVerified ?? 0} KYC verified`,
      icon: UserCheck,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: syncStatus === "synced",
      onClick: () => {
        setSyncStatus((prev) => (prev === "synced" ? "" : "synced"));
        setStatus("");
        setPage(1);
      },
    },
    {
      key: "pending_sync",
      label: "Pending CBS Sync",
      value: summary.pendingSync ?? 0,
      hint: "Active & ₹200+ paid",
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: syncStatus === "pending_sync",
      onClick: () => {
        setSyncStatus((prev) => (prev === "pending_sync" ? "" : "pending_sync"));
        setStatus("");
        setPage(1);
      },
    },
    {
      key: "pending_kyc",
      label: "Pending CBS KYC",
      value: summary.pendingKyc ?? 0,
      hint: `${summary.paidEligible ?? 0} total paid-eligible`,
      icon: AlertCircle,
      iconClass: "bg-indigo-50 text-indigo-700",
      active: false,
      onClick: () => {
        setSyncStatus("synced");
        setStatus("");
        setPage(1);
      },
    },
  ];

  const renderAddress = (addr, comm = false) => {
    if (!addr) return "—";
    const parts = comm
      ? [
          addr.commAddress1,
          addr.commAddress2,
          addr.commVillageTown,
          addr.commDistrict,
          addr.commState,
          addr.commPincode,
          addr.commCountry,
        ]
      : [
          addr.address1,
          addr.address2,
          addr.villageTown,
          addr.district,
          addr.state,
          addr.pincode,
          addr.country,
        ];
    const joined = parts.filter(Boolean).join(", ");
    return joined || "—";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Utkal Website Members
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Approved ₹200-paid members from the shared Utkal Finance database and their CBS onboarding status.
          </p>
        </div>

        {canSync && (
          <button
            type="button"
            disabled={syncingAll}
            onClick={handleSyncAll}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw size={16} className={syncingAll ? "animate-spin" : ""} />
            {syncingAll ? "Syncing Members..." : "Sync Members Now"}
          </button>
        )}
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(
          ({ key, label, value, hint, icon: Icon, iconClass, active, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              className={`text-left rounded-xl border bg-white p-5 shadow-2xs transition ${
                active
                  ? "border-blue-900/60 ring-1 ring-blue-900/15"
                  : "border-slate-200/90 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconClass}`}
                >
                  <Icon size={17} />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-bold tabular-nums text-gray-900">
                {value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{hint}</p>
            </button>
          )
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-wrap gap-3 p-4 border-b border-slate-200/80 bg-slate-50/40">
          <div className="relative flex-1 min-w-56">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search member ID, name, phone, email, UTR, PAN..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={syncStatus}
            onChange={(e) => {
              setSyncStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All CBS Sync</option>
            <option value="synced">Synced to CBS</option>
            <option value="pending_sync">Pending Sync</option>
            <option value="ineligible">Ineligible</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Website Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            value={credentialsEmailStatus}
            onChange={(e) => {
              setCredentialsEmailStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Email Status</option>
            <option value="sent">Email Sent</option>
            <option value="pending">Email Pending</option>
            <option value="failed">Email Failed</option>
          </select>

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
            type="button"
            onClick={fetchMembers}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            Loading website members...
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No website members found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50/70 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Membership & Shares</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Website / Email</th>
                  <th className="px-4 py-3">CBS Sync & KYC</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {members.map((m) => {
                  const isSyncingThis =
                    syncingMemberId === String(m._id) ||
                    syncingMemberId === String(m.memberId);

                  return (
                    <tr key={m._id || m.memberId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-gray-900">
                          {m.name || "Unnamed Member"}
                        </p>
                        <p className="text-xs font-mono text-blue-900 mt-0.5">
                          {m.memberId || "No Member ID"}
                        </p>
                        {m.applicationRefId && (
                          <p className="text-[11px] text-slate-400">
                            App: {m.applicationRefId}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="text-gray-900 tabular-nums">
                          {m.mobile || "—"}
                        </p>
                        <p className="text-xs text-slate-500 break-all">
                          {m.email || "—"}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-gray-900">
                          {m.membershipType || "Member"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {m.numberOfShares ?? 0} shares • Total{" "}
                          {formatCurrency(m.totalContribution)}
                        </p>
                        {m.branch && (
                          <p className="text-xs font-medium text-blue-900 mt-0.5">
                            Branch: {m.branch}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          Joined {formatDate(m.joiningDate)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-gray-900 tabular-nums">
                          {formatCurrency(m.paidAmount)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {m.paymentDetails?.method || "—"}
                          {m.paymentDetails?.utrNumber
                            ? ` • ${m.paymentDetails.utrNumber}`
                            : ""}
                        </p>
                        {m.paymentDetails?.paidAt && (
                          <p className="text-[11px] text-slate-400">
                            {formatDate(m.paymentDetails.paidAt)}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top space-y-1.5">
                        <div>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                              STATUS_BADGES[m.status] || STATUS_BADGES.inactive
                            }`}
                          >
                            {m.status}
                          </span>
                        </div>
                        <div>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                              EMAIL_BADGES[m.credentialsEmailStatus] ||
                              EMAIL_BADGES.pending
                            }`}
                          >
                            Email: {m.credentialsEmailStatus || "pending"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        {m.syncState === "synced" && m.cbsCustomer ? (
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${SYNC_BADGES.synced}`}
                            >
                              Synced • {m.cbsCustomer.customerCode}
                            </span>
                            <div>
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                                  KYC_BADGES[m.cbsCustomer.kycStatus] ||
                                  KYC_BADGES.pending
                                }`}
                              >
                                KYC: {m.cbsCustomer.kycStatus}
                              </span>
                            </div>
                          </div>
                        ) : m.syncState === "pending_sync" ? (
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${SYNC_BADGES.pending_sync}`}
                            >
                              Pending Sync
                            </span>
                            {m.syncErrorReason && (
                              <p className="text-[11px] text-red-600 max-w-48">
                                {m.syncErrorReason}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${SYNC_BADGES.ineligible}`}
                          >
                            Ineligible
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => handleViewMember(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
                        >
                          <Eye size={13} />
                          View
                        </button>

                        {canSync && m.syncState !== "synced" && m.eligibleForSync && (
                          <button
                            type="button"
                            disabled={isSyncingThis}
                            onClick={() => handleSyncSingle(m)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                          >
                            <RefreshCw
                              size={12}
                              className={isSyncingThis ? "animate-spin" : ""}
                            />
                            {isSyncingThis ? "Syncing..." : "Sync"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3.5">
          <p className="text-xs sm:text-sm text-slate-500">
            Showing{" "}
            <span className="font-medium text-slate-700 tabular-nums">
              {members.length}
            </span>{" "}
            of{" "}
            <span className="font-medium text-slate-700 tabular-nums">
              {pagination.total ?? 0}
            </span>{" "}
            members • Page{" "}
            <span className="font-medium text-slate-700 tabular-nums">
              {pagination.page ?? 1}
            </span>{" "}
            of{" "}
            <span className="font-medium text-slate-700 tabular-nums">
              {pagination.totalPages ?? 1}
            </span>
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={loading || page >= (pagination.totalPages || 1)}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {selectedMember && (
        <SideDrawer
          title={selectedMember.name || "Website Member"}
          subtitle={`${selectedMember.memberId || ""}${
            selectedMember.applicationRefId
              ? ` • App: ${selectedMember.applicationRefId}`
              : ""
          }`}
          maxWidth="max-w-3xl"
          onClose={() => setSelectedMember(null)}
        >
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    CBS Sync Status
                  </p>
                  {selectedMember.cbsCustomer ? (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-emerald-700">
                        Synced as {selectedMember.cbsCustomer.customerCode}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                          KYC_BADGES[selectedMember.cbsCustomer.kycStatus] ||
                          KYC_BADGES.pending
                        }`}
                      >
                        KYC: {selectedMember.cbsCustomer.kycStatus}
                      </span>
                      {selectedMember.cbsCustomer.homeBranch?.branchName && (
                        <span className="text-xs text-slate-500">
                          Branch: {selectedMember.cbsCustomer.homeBranch.branchCode} -{" "}
                          {selectedMember.cbsCustomer.homeBranch.branchName}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="mt-1">
                      <p className="text-sm font-medium text-amber-700">
                        {selectedMember.eligibleForSync
                          ? "Not yet synced to CBS"
                          : "Not eligible for sync (requires active status & ₹200+ payment)"}
                      </p>
                      {selectedMember.syncErrorReason && (
                        <p className="mt-1 text-xs text-red-600">
                          Last sync error: {selectedMember.syncErrorReason}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {selectedMember.cbsCustomer && (
                    <Link
                      to="/dashboard/customers"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
                    >
                      Open Customers
                      <ExternalLink size={12} />
                    </Link>
                  )}

                  {canSync &&
                    !selectedMember.cbsCustomer &&
                    selectedMember.eligibleForSync && (
                      <button
                        type="button"
                        disabled={syncingMemberId === String(selectedMember._id)}
                        onClick={() => handleSyncSingle(selectedMember)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        <RefreshCw
                          size={12}
                          className={
                            syncingMemberId === String(selectedMember._id)
                              ? "animate-spin"
                              : ""
                          }
                        />
                        Sync to CBS
                      </button>
                    )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">
                  Website Record, Membership & Share Capital
                </h3>
                {loadingDetail && (
                  <span className="text-xs text-slate-400">Refreshing...</span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <InfoField label="Member ID" value={selectedMember.memberId} />
                <InfoField
                  label="Application Ref ID"
                  value={selectedMember.applicationRefId}
                />
                <InfoField
                  label="Application Object ID"
                  value={selectedMember.applicationId}
                />
                <InfoField
                  label="Website User ID"
                  value={selectedMember.userId}
                />
                <InfoField label="Website Status" value={selectedMember.status} />
                <InfoField label="Website Role" value={selectedMember.role} />
                <InfoField
                  label="Website Branch"
                  value={
                    selectedMember.branch ||
                    selectedMember.membershipDetails?.branch
                  }
                />
                <InfoField
                  label="Introducer"
                  value={
                    selectedMember.introducer ||
                    selectedMember.membershipDetails?.introducer
                  }
                />
                <InfoField
                  label="Employee ID"
                  value={
                    selectedMember.empId ||
                    selectedMember.membershipDetails?.empId
                  }
                />
                <InfoField
                  label="Membership Type"
                  value={
                    selectedMember.membershipType ||
                    selectedMember.membershipDetails?.membershipType
                  }
                />
                <InfoField
                  label="Membership Fee"
                  value={formatCurrency(
                    selectedMember.membershipAmount ??
                      selectedMember.membershipDetails?.membershipAmount
                  )}
                />
                <InfoField
                  label="Preferred Communication"
                  value={
                    selectedMember.membershipDetails?.preferredCommunication
                  }
                />
                <InfoField
                  label="Number of Shares"
                  value={selectedMember.numberOfShares}
                />
                <InfoField
                  label="Share Value"
                  value={formatCurrency(selectedMember.shareValue)}
                />
                <InfoField
                  label="Processing Fee"
                  value={formatCurrency(selectedMember.processingFee)}
                />
                <InfoField
                  label="Total Contribution"
                  value={formatCurrency(selectedMember.totalContribution)}
                />
                <InfoField
                  label="Joining Date"
                  value={formatDate(selectedMember.joiningDate)}
                />
                <InfoField
                  label="Credentials Email"
                  value={selectedMember.credentialsEmailStatus}
                />
                <InfoField
                  label="Created At"
                  value={formatDate(selectedMember.createdAt)}
                />
                <InfoField
                  label="Updated At"
                  value={formatDate(selectedMember.updatedAt)}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900">
                Payment Details
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <InfoField
                  label="Payment Method"
                  value={selectedMember.paymentDetails?.method}
                />
                <InfoField
                  label="Paid Amount"
                  value={formatCurrency(selectedMember.paidAmount)}
                />
                <InfoField
                  label="UTR / Reference"
                  value={selectedMember.paymentDetails?.utrNumber}
                />
                <InfoField
                  label="Paid At"
                  value={formatDate(selectedMember.paymentDetails?.paidAt)}
                />
                <InfoField
                  label="Receipt URL"
                  value={selectedMember.paymentDetails?.receiptUrl}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900">
                Personal & Contact Details
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <InfoField
                  label="Title"
                  value={selectedMember.personalDetails?.title}
                />
                <InfoField
                  label="First Name"
                  value={selectedMember.personalDetails?.firstName}
                />
                <InfoField
                  label="Middle Name"
                  value={selectedMember.personalDetails?.middleName}
                />
                <InfoField
                  label="Last Name"
                  value={selectedMember.personalDetails?.lastName}
                />
                <InfoField
                  label="Relationship Prefix"
                  value={selectedMember.personalDetails?.relationshipPrefix}
                />
                <InfoField
                  label="Father / Legal Name"
                  value={selectedMember.personalDetails?.fatherLegalName}
                />
                <InfoField
                  label="Date of Birth"
                  value={selectedMember.personalDetails?.dob}
                />
                <InfoField
                  label="Age"
                  value={selectedMember.personalDetails?.age}
                />
                <InfoField
                  label="Gender"
                  value={selectedMember.personalDetails?.gender}
                />
                <InfoField
                  label="Marital Status"
                  value={selectedMember.personalDetails?.maritalStatus}
                />
                <InfoField
                  label="Education"
                  value={selectedMember.personalDetails?.education}
                />
                <InfoField
                  label="Religion"
                  value={selectedMember.personalDetails?.religion}
                />
                <InfoField
                  label="Category"
                  value={selectedMember.personalDetails?.category}
                />
                <InfoField
                  label="Occupation"
                  value={selectedMember.personalDetails?.occupation}
                />
                <InfoField
                  label="PAN"
                  value={selectedMember.personalDetails?.pan}
                />
                <InfoField
                  label="Primary Mobile"
                  value={
                    selectedMember.mobile ||
                    selectedMember.contactDetails?.mobile
                  }
                />
                <InfoField
                  label="Alt Mobile"
                  value={selectedMember.contactDetails?.altMobile}
                />
                <InfoField
                  label="Email"
                  value={
                    selectedMember.email || selectedMember.contactDetails?.email
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Residential Address
                  </p>
                  <InfoField
                    label="Address Line 1"
                    value={selectedMember.addressDetails?.address1}
                  />
                  <InfoField
                    label="Address Line 2"
                    value={selectedMember.addressDetails?.address2}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <InfoField
                      label="Village / Town"
                      value={selectedMember.addressDetails?.villageTown}
                    />
                    <InfoField
                      label="District"
                      value={selectedMember.addressDetails?.district}
                    />
                    <InfoField
                      label="State"
                      value={selectedMember.addressDetails?.state}
                    />
                    <InfoField
                      label="Pincode"
                      value={selectedMember.addressDetails?.pincode}
                    />
                    <InfoField
                      label="Country"
                      value={selectedMember.addressDetails?.country}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Communication Address (
                    {selectedMember.addressDetails?.sameAsResidential !== false
                      ? "Same as Residential"
                      : "Different"}
                    )
                  </p>
                  {selectedMember.addressDetails?.sameAsResidential !== false ? (
                    <InfoField
                      label="Address"
                      value={renderAddress(selectedMember.addressDetails, false)}
                    />
                  ) : (
                    <>
                      <InfoField
                        label="Address Line 1"
                        value={selectedMember.addressDetails?.commAddress1}
                      />
                      <InfoField
                        label="Address Line 2"
                        value={selectedMember.addressDetails?.commAddress2}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <InfoField
                          label="Village / Town"
                          value={selectedMember.addressDetails?.commVillageTown}
                        />
                        <InfoField
                          label="District"
                          value={selectedMember.addressDetails?.commDistrict}
                        />
                        <InfoField
                          label="State"
                          value={selectedMember.addressDetails?.commState}
                        />
                        <InfoField
                          label="Pincode"
                          value={selectedMember.addressDetails?.commPincode}
                        />
                        <InfoField
                          label="Country"
                          value={selectedMember.addressDetails?.commCountry}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900">
                Nominee & Guardian Details
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <InfoField
                  label="Nominee Name"
                  value={selectedMember.nomineeDetails?.fullName}
                />
                <InfoField
                  label="Relationship"
                  value={selectedMember.nomineeDetails?.relationship}
                />
                <InfoField
                  label="Nominee DOB"
                  value={selectedMember.nomineeDetails?.dob}
                />
                <InfoField
                  label="Nominee Mobile"
                  value={selectedMember.nomineeDetails?.mobile}
                />
                <InfoField
                  label="Same Address as Applicant"
                  value={formatBoolean(
                    selectedMember.nomineeDetails?.sameAsApplicant
                  )}
                />
                <InfoField
                  label="Is Minor"
                  value={formatBoolean(selectedMember.nomineeDetails?.isMinor)}
                />
                <InfoField
                  label="Guardian Name"
                  value={selectedMember.nomineeDetails?.guardianName}
                />
                <InfoField
                  label="Guardian Relationship"
                  value={selectedMember.nomineeDetails?.guardianRelationship}
                />
                <div className="col-span-2 sm:col-span-3">
                  <InfoField
                    label="Nominee Address"
                    value={selectedMember.nomineeDetails?.address}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900">
                KYC & Uploaded Documents
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <InfoField
                  label="ID Proof Type"
                  value={selectedMember.documentDetails?.idProofType}
                />
                <InfoField
                  label="ID Proof Number"
                  value={selectedMember.documentDetails?.idProofNumber}
                />
                <InfoField
                  label="Address Proof Type"
                  value={selectedMember.documentDetails?.addressProofType}
                />
                <InfoField
                  label="Address Proof Number"
                  value={selectedMember.documentDetails?.addressProofNumber}
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-600">
                  Document Files & Links
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["ID Proof", selectedMember.documentDetails?.idProofUrl],
                    [
                      "Address Proof",
                      selectedMember.documentDetails?.addressProofUrl,
                    ],
                    ["Photo", selectedMember.documentDetails?.photoUrl],
                    ["Signature", selectedMember.documentDetails?.signatureUrl],
                    [
                      "Payment Receipt",
                      selectedMember.paymentDetails?.receiptUrl ||
                        selectedMember.documentDetails?.paymentReceiptUrl,
                    ],
                  ]
                    .filter(([, url]) => Boolean(url && String(url).trim()))
                    .map(([label, url]) =>
                      isSafeUrl(url) ? (
                        <a
                          key={label}
                          href={resolveDocUrl(url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50"
                        >
                          {label}
                          <ExternalLink size={12} />
                        </a>
                      ) : (
                        <span
                          key={label}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                        >
                          {label}: {String(url)}
                        </span>
                      )
                    )}
                </div>

                {Array.isArray(
                  selectedMember.documentDetails?.additionalDocuments
                ) &&
                  selectedMember.documentDetails.additionalDocuments.length >
                    0 && (
                    <div className="pt-2 space-y-1.5">
                      <p className="text-xs font-medium text-slate-500">
                        Additional Documents
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedMember.documentDetails.additionalDocuments.map(
                          (doc, idx) => {
                            const label =
                              doc.documentName ||
                              doc.documentType ||
                              `Document ${idx + 1}`;
                            return isSafeUrl(doc.documentUrl) ? (
                              <a
                                key={doc._id || idx}
                                href={resolveDocUrl(doc.documentUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50"
                              >
                                {label}
                                <ExternalLink size={12} />
                              </a>
                            ) : (
                              <span
                                key={doc._id || idx}
                                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                              >
                                {label}
                              </span>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}
              </div>
            </div>

            {selectedMember.applicationDetails && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold text-gray-900">
                  Application Approval, Witnesses & Declaration
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <InfoField
                    label="Application Status"
                    value={selectedMember.applicationDetails.status}
                  />
                  <InfoField
                    label="Approval Status"
                    value={selectedMember.applicationDetails.approvalStatus}
                  />
                  <InfoField
                    label="Submitted At"
                    value={formatDate(
                      selectedMember.applicationDetails.submittedAt
                    )}
                  />
                  <InfoField
                    label="Reviewed At"
                    value={formatDate(
                      selectedMember.applicationDetails.reviewedAt
                    )}
                  />
                  <InfoField
                    label="Receipt File Name"
                    value={
                      selectedMember.applicationDetails.paymentDetails
                        ?.receiptFileName
                    }
                  />
                  <InfoField
                    label="Signature Name"
                    value={
                      selectedMember.applicationDetails.declarationDetails
                        ?.signatureName
                    }
                  />
                  <InfoField
                    label="Declaration Date"
                    value={
                      selectedMember.applicationDetails.declarationDetails
                        ?.declarationDate
                    }
                  />
                  <InfoField
                    label="Witness 1 Name"
                    value={
                      selectedMember.applicationDetails.witnessDetails
                        ?.witness1Name
                    }
                  />
                  <InfoField
                    label="Witness 1 Mobile"
                    value={
                      selectedMember.applicationDetails.witnessDetails
                        ?.witness1Mobile
                    }
                  />
                  <InfoField
                    label="Witness 1 Occupation"
                    value={
                      selectedMember.applicationDetails.witnessDetails
                        ?.witness1Occupation
                    }
                  />
                  <InfoField
                    label="Witness 1 Address"
                    value={
                      selectedMember.applicationDetails.witnessDetails
                        ?.witness1Address
                    }
                  />
                  {selectedMember.applicationDetails.witnessDetails
                    ?.witness2Name && (
                    <>
                      <InfoField
                        label="Witness 2 Name"
                        value={
                          selectedMember.applicationDetails.witnessDetails
                            .witness2Name
                        }
                      />
                      <InfoField
                        label="Witness 2 Mobile"
                        value={
                          selectedMember.applicationDetails.witnessDetails
                            .witness2Mobile
                        }
                      />
                    </>
                  )}
                </div>
              </div>
            )}

            {(() => {
              const extraEntries = Object.entries(selectedMember).filter(
                ([key, val]) =>
                  !KNOWN_MEMBER_KEYS.has(key) &&
                  val !== undefined &&
                  val !== null &&
                  val !== ""
              );
              if (extraEntries.length === 0) return null;
              return (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Additional Website Fields
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {extraEntries.map(([key, val]) => (
                      <InfoField
                        key={key}
                        label={key}
                        value={
                          typeof val === "object"
                            ? JSON.stringify(val)
                            : String(val)
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </SideDrawer>
      )}
    </div>
  );
}
