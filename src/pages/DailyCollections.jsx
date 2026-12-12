import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import AssociateCommissionsTab from "../components/dailyCollections/AssociateCommissionsTab";
import AssociateMembersTab from "../components/dailyCollections/AssociateMembersTab";
import BatchDetailsDrawer from "../components/dailyCollections/BatchDetailsDrawer";
import CollectionBatchesTab from "../components/dailyCollections/CollectionBatchesTab";
import NewCollectionBatchDrawer from "../components/dailyCollections/NewCollectionBatchDrawer";

export default function DailyCollections({ embeddedInPortal = false }) {
  const { user } = useAuth();
  const { can } = usePermission();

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
      setBanner(data.message || "Commission paid.");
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
      setBanner(data.message || "Associate collection access updated.");
      fetchAssociates();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update associate collection access"
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {embeddedInPortal ? (
            <>
              <h1 className="text-lg font-semibold text-slate-900">
                Daily Collections &amp; Commissions
              </h1>
              <p className="text-xs text-slate-500">
                Submit daily field collections for Savings, RD, and Loan EMIs and track your commissions.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-gray-900">
                Associate Daily Collections
              </h1>
              <p className="text-sm text-gray-500">
                Record, verify, and settle Associate Member daily field collections into customer ledgers.
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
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
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canSubmit && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setShowNewBatch(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus size={16} />
              New Daily Collection
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => handleSelectTab("batches")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === "batches"
              ? "bg-blue-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Collection Batches
        </button>

        {canViewCommissions && (
          <button
            type="button"
            onClick={() => handleSelectTab("commissions")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === "commissions"
                ? "bg-blue-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Associate Commissions
          </button>
        )}

        {!embeddedInPortal && !isAssociate && canApprove && (
          <button
            type="button"
            onClick={() => handleSelectTab("associates")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === "associates"
                ? "bg-blue-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Associate Members
          </button>
        )}
      </div>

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
            setShowNewBatch(false);
            fetchBatches();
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
            fetchBatches();
          }}
        />
      )}
    </div>
  );
}
