import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import AssociateCommissionsTab from "../components/dailyCollections/AssociateCommissionsTab";
import AssociateMembersTab from "../components/dailyCollections/AssociateMembersTab";
import BatchDetailsDrawer from "../components/dailyCollections/BatchDetailsDrawer";
import CollectionBatchesTab from "../components/dailyCollections/CollectionBatchesTab";
import NewCollectionBatchDrawer from "../components/dailyCollections/NewCollectionBatchDrawer";
import PageHeader from "../components/common/PageHeader";
import UnderlineTabs from "../components/common/UnderlineTabs";

export default function DailyCollections({ embeddedInPortal = false }) {
  const { user } = useAuth();
  const { can } = usePermission();
  const toast = useToast();

  const isAssociate = Boolean(user?.isAssociate || user?.role === "associate");
  const canSubmit = can("daily_collections.submit") || isAssociate;
  const canApprove = can("daily_collections.approve");
  const canViewCommissions = can("commissions.view") || isAssociate;
  const canPayCommissions = can("commissions.pay");
  const canToggleAccess = ["super_admin", "branch_manager"].includes(user?.role);

  const [activeTab, setActiveTab] = useState("batches");
  const [batches, setBatches] = useState([]);
  const [batchSummary, setBatchSummary] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });

  const [commissions, setCommissions] = useState([]);
  const [commSummary, setCommSummary] = useState([]);
  const [commStatusFilter, setCommStatusFilter] = useState("");

  const [associates, setAssociates] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [showNewBatch, setShowNewBatch] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/daily-collections", {
        params: {
          page,
          limit: 15,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setBatches(data.data || []);
      setBatchSummary(data.summary || []);
      setPagination(data.pagination || { totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load collection batches");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  const fetchCommissions = useCallback(async () => {
    if (!canViewCommissions) return;
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/daily-collections/commissions", {
        params: commStatusFilter ? { status: commStatusFilter } : {},
      });
      setCommissions(data.data || []);
      setCommSummary(data.summary || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load commissions");
    } finally {
      setLoading(false);
    }
  }, [canViewCommissions, commStatusFilter]);

  const fetchAssociates = useCallback(async () => {
    try {
      const { data } = await api.get("/daily-collections/associates");
      setAssociates(data.data || []);
    } catch {
      // Non-fatal if associate user cannot list others
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (activeTab === "batches") {
        try {
          const { data } = await api.get("/daily-collections", {
            params: {
              page,
              limit: 15,
              ...(statusFilter ? { status: statusFilter } : {}),
              ...(search.trim() ? { search: search.trim() } : {}),
            },
          });
          if (!cancelled) {
            setError("");
            setBatches(data.data || []);
            setBatchSummary(data.summary || []);
            setPagination(data.pagination || { totalPages: 1, total: 0 });
          }
        } catch (err) {
          if (!cancelled) {
            setError(
              err.response?.data?.message || "Failed to load collection batches"
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      } else if (activeTab === "commissions") {
        if (!canViewCommissions) {
          if (!cancelled) setLoading(false);
          return;
        }
        try {
          const { data } = await api.get("/daily-collections/commissions", {
            params: commStatusFilter ? { status: commStatusFilter } : {},
          });
          if (!cancelled) {
            setError("");
            setCommissions(data.data || []);
            setCommSummary(data.summary || []);
          }
        } catch (err) {
          if (!cancelled) {
            setError(
              err.response?.data?.message || "Failed to load commissions"
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      } else if (activeTab === "associates") {
        try {
          const { data } = await api.get("/daily-collections/associates");
          if (!cancelled) setAssociates(data.data || []);
        } catch {
          // Non-fatal if associate user cannot list others
        } finally {
          if (!cancelled) setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTab, page, statusFilter, search, canViewCommissions, commStatusFilter]);

  useEffect(() => {
    if (isAssociate) return;
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get("/daily-collections/associates");
        if (!cancelled) setAssociates(data.data || []);
      } catch {
        // Non-fatal if associate user cannot list others
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAssociate]);

  const handleSelectTab = (tab) => {
    if (tab === activeTab) return;
    setLoading(true);
    setError("");
    setActiveTab(tab);
  };

  const handlePayCommission = async (commId) => {
    try {
      setError("");
      const { data } = await api.post(
        `/daily-collections/commissions/${commId}/pay`,
        { payoutMode: "cash" }
      );
      const msg = data.message || "Commission paid.";
      setBanner(msg);
      toast.success(msg);
      fetchCommissions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to pay commission");
    }
  };

  const handleToggleAssociateAccess = async (assoc) => {
    try {
      setError("");
      const nextEnabled = !assoc.collectionAccessEnabled;
      const { data } = await api.post("/daily-collections/associates/toggle", {
        websiteMemberId: assoc.websiteMemberId,
        userId: assoc.userId,
        associateMemberId: assoc.memberId,
        enabled: nextEnabled,
      });
      const msg = data.message || "Associate collection access updated.";
      setBanner(msg);
      toast.success(msg);
      fetchAssociates();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update associate collection access"
      );
    }
  };

  return (
    <div className="space-y-4">
      {embeddedInPortal ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold text-slate-900">
              Daily Collections &amp; Commissions
            </h1>
            <p className="text-xs text-slate-500">
              Submit daily field collections for Savings, RD, and Loan EMIs and track your commissions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (activeTab === "batches") fetchBatches();
                else if (activeTab === "commissions") fetchCommissions();
                else {
                  setLoading(true);
                  fetchAssociates().finally(() => setLoading(false));
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            {canSubmit && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setShowNewBatch(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus size={14} />
                New Daily Collection
              </button>
            )}
          </div>
        </div>
      ) : (
        <PageHeader
          title="Associate Daily Collections"
          subtitle="Record, verify, and settle Associate Member daily field collections into customer ledgers."
          actions={
            <>
              <button
                type="button"
                onClick={() => {
                  if (activeTab === "batches") fetchBatches();
                  else if (activeTab === "commissions") fetchCommissions();
                  else {
                    setLoading(true);
                    fetchAssociates().finally(() => setLoading(false));
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw size={14} />
                Refresh
              </button>

              {canSubmit && (
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setShowNewBatch(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  <Plus size={14} />
                  New Daily Collection
                </button>
              )}
            </>
          }
        />
      )}

      <UnderlineTabs
        activeTab={activeTab}
        onChange={handleSelectTab}
        tabs={[
          { id: "batches", label: "Collection Batches" },
          ...(canViewCommissions
            ? [{ id: "commissions", label: "Associate Commissions" }]
            : []),
          ...(!embeddedInPortal && !isAssociate && canApprove
            ? [{ id: "associates", label: "Associate Members" }]
            : []),
        ]}
      />

      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner("")}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeTab === "batches" && (
        <CollectionBatchesTab
          batches={batches}
          batchSummary={batchSummary}
          loading={loading}
          search={search}
          onSearchChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          statusFilter={statusFilter}
          onStatusFilterChange={(val) => {
            setPage(1);
            setStatusFilter(val);
          }}
          page={page}
          onPageChange={setPage}
          pagination={pagination}
          canApprove={canApprove}
          onOpenBatchDetails={(batch) => {
            setSelectedBatch(batch);
            setError("");
          }}
        />
      )}

      {activeTab === "commissions" && (
        <AssociateCommissionsTab
          commissions={commissions}
          commSummary={commSummary}
          commStatusFilter={commStatusFilter}
          onCommStatusFilterChange={setCommStatusFilter}
          loading={loading}
          canPayCommissions={canPayCommissions}
          onPayCommission={handlePayCommission}
        />
      )}

      {activeTab === "associates" && !embeddedInPortal && !isAssociate && (
        <AssociateMembersTab
          associates={associates}
          loading={loading}
          canToggleAccess={canToggleAccess}
          onToggleAssociateAccess={handleToggleAssociateAccess}
        />
      )}

      {showNewBatch && (
        <NewCollectionBatchDrawer
          isAssociate={isAssociate}
          user={user}
          associates={associates}
          onClose={() => setShowNewBatch(false)}
          onError={setError}
          onSubmitted={(msg) => {
            setBanner(msg);
            toast.success(msg);
            setShowNewBatch(false);
            fetchBatches();
            window.dispatchEvent(new Event("cbs:daily-collections-updated"));
          }}
        />
      )}

      {selectedBatch && (
        <BatchDetailsDrawer
          key={selectedBatch._id}
          batch={selectedBatch}
          canApprove={canApprove}
          onClose={() => setSelectedBatch(null)}
          onError={setError}
          onUpdated={(nextBatch, msg) => {
            setSelectedBatch(nextBatch);
            setBanner(msg);
            toast.success(msg);
            fetchBatches();
            window.dispatchEvent(new Event("cbs:daily-collections-updated"));
          }}
        />
      )}
    </div>
  );
}
