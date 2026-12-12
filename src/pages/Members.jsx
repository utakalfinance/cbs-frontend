import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import MemberDetailsDrawer from "../components/members/MemberDetailsDrawer";
import MembersTable from "../components/members/MembersTable";
import MemberSummaryCards from "../components/members/MemberSummaryCards";
import usePermission from "../hooks/usePermission";
import api from "../lib/api";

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

  const [loading, setLoading] = useState(true);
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

  const queryParams = useCallback(
    () => ({
      page,
      limit: 10,
      search: search || undefined,
      status: status || undefined,
      syncStatus: syncStatus || undefined,
      credentialsEmailStatus: credentialsEmailStatus || undefined,
    }),
    [page, search, status, syncStatus, credentialsEmailStatus]
  );

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/members", { params: queryParams() });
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
  }, [queryParams]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await api.get("/members", { params: queryParams() });
        if (!cancelled) {
          setError("");
          setMembers(response.data?.data || []);
          setSummary(response.data?.summary || {});
          setPagination(response.data?.pagination || {});
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Failed to load website members."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [queryParams]);

  const handleSyncAll = async () => {
    setSyncingAll(true);
    setError("");
    setMessage("");
    try {
      const { data } = await api.post("/members/sync");
      setMessage(data?.message || "Website member sync completed.");
      await fetchMembers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to run member sync.");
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
    setLoading(true);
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

      <MemberSummaryCards
        summary={summary}
        status={status}
        syncStatus={syncStatus}
        credentialsEmailStatus={credentialsEmailStatus}
        onResetFilters={() => {
          setStatus("");
          setSyncStatus("");
          setCredentialsEmailStatus("");
          setPage(1);
          setLoading(true);
        }}
        onToggleSyncStatus={(next) => {
          setSyncStatus((prev) => (prev === next ? "" : next));
          setStatus("");
          setPage(1);
          setLoading(true);
        }}
        onSelectPendingKyc={() => {
          setSyncStatus("synced");
          setStatus("");
          setPage(1);
          setLoading(true);
        }}
      />

      <MembersTable
        members={members}
        pagination={pagination}
        loading={loading}
        canSync={canSync}
        syncingMemberId={syncingMemberId}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        syncStatus={syncStatus}
        onSyncStatusChange={(val) => {
          setSyncStatus(val);
          setPage(1);
          setLoading(true);
        }}
        status={status}
        onStatusChange={(val) => {
          setStatus(val);
          setPage(1);
          setLoading(true);
        }}
        credentialsEmailStatus={credentialsEmailStatus}
        onCredentialsEmailStatusChange={(val) => {
          setCredentialsEmailStatus(val);
          setPage(1);
          setLoading(true);
        }}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onRefresh={fetchMembers}
        page={page}
        onPageChange={(nextPage) => {
          setPage(nextPage);
          setLoading(true);
        }}
        onViewMember={handleViewMember}
        onSyncSingle={handleSyncSingle}
      />

      {selectedMember && (
        <MemberDetailsDrawer
          member={selectedMember}
          loadingDetail={loadingDetail}
          canSync={canSync}
          syncingMemberId={syncingMemberId}
          onSyncSingle={handleSyncSingle}
          onClose={() => setSelectedMember(null)}
        />
      )}
    </div>
  );
}
