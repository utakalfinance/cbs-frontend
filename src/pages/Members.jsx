import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import MemberDetailsDrawer from "../components/members/MemberDetailsDrawer";
import MembersTable from "../components/members/MembersTable";
import MemberSummaryCards from "../components/members/MemberSummaryCards";
import PageHeader from "../components/common/PageHeader";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import api from "../lib/api";

export default function Members() {
  const { can } = usePermission();
  const toast = useToast();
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
  const [syncingBulk, setSyncingBulk] = useState(false);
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
      const msg = data?.message || "Website member sync completed.";
      setMessage(msg);
      toast.success(msg);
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
      const msg = data?.message || "Member synced to CBS.";
      setMessage(msg);
      toast.success(msg);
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

  const handleSyncSelected = async (selectedMembers) => {
    if (!selectedMembers?.length) return;
    setSyncingBulk(true);
    setError("");
    setMessage("");
    let ok = 0;
    let fail = 0;
    for (const m of selectedMembers) {
      const targetId = m?._id || m?.memberId;
      if (!targetId) continue;
      try {
        await api.post(`/members/${targetId}/sync`);
        ok += 1;
      } catch {
        fail += 1;
      }
    }
    if (ok > 0) {
      const msg = `Synced ${ok} selected member(s) to CBS.${fail > 0 ? ` ${fail} failed.` : ""}`;
      setMessage(msg);
      if (fail > 0) {
        toast.warning(msg);
      } else {
        toast.success(msg);
      }
    }
    if (fail > 0 && ok === 0) {
      setError("Failed to sync selected members.");
      toast.error("Failed to sync selected members.");
    }
    await fetchMembers();
    setSyncingBulk(false);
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
    <div className="space-y-4">
      <PageHeader
        title="Website Members"
        subtitle="Approved ₹200-paid members from the shared Utkal Finance database and their CBS onboarding status."
        actions={
          canSync && (
            <button
              type="button"
              disabled={syncingAll}
              onClick={handleSyncAll}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={syncingAll ? "animate-spin" : ""}
              />
              {syncingAll ? "Syncing Members..." : "Sync All Eligible"}
            </button>
          )
        }
      />

      {message && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          <AlertCircle size={15} className="shrink-0" />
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
        syncingBulk={syncingBulk}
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
        onSyncSelected={handleSyncSelected}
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
