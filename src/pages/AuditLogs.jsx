import { useCallback, useEffect, useState } from "react";
import { Download, Eye, RefreshCw, Search } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import AuditLogDetails from "../components/audit/AuditLogDetails";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import SideDrawer from "../components/common/SideDrawer";
import StatusBadge from "../components/common/StatusBadge";

const MODULES = [
  "auth",
  "customers",
  "accounts",
  "transactions",
  "deposits",
  "withdrawals",
  "transfers",
  "beneficiaries",
  "gl",
  "term_deposits",
  "loans",
  "employees",
  "branches",
  "reports",
  "audit",
];

export default function AuditLogs() {
  const { can } = usePermission();
  const canExport = can("reports.export");

  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    success: 0,
    failure: 0,
    denied: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0,
  });

  const [filters, setFilters] = useState({
    search: "",
    module: "",
    outcome: "",
    actorRole: "",
    fromDate: "",
    toDate: "",
  });

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError("");
        const { data } = await api.get("/audit", {
          params: {
            page,
            limit: 15,
            ...(filters.search ? { search: filters.search } : {}),
            ...(filters.module ? { module: filters.module } : {}),
            ...(filters.outcome ? { outcome: filters.outcome } : {}),
            ...(filters.actorRole ? { actorRole: filters.actorRole } : {}),
            ...(filters.fromDate ? { fromDate: filters.fromDate } : {}),
            ...(filters.toDate ? { toDate: filters.toDate } : {}),
          },
        });
        setLogs(data.data?.logs || []);
        setSummary(
          data.data?.summary || { total: 0, success: 0, failure: 0, denied: 0 }
        );
        setPagination(data.data?.pagination || { page: 1, pages: 1, total: 0 });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load audit logs");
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
        const { data } = await api.get("/audit", {
          params: {
            page: 1,
            limit: 15,
            ...(filters.search ? { search: filters.search } : {}),
            ...(filters.module ? { module: filters.module } : {}),
            ...(filters.outcome ? { outcome: filters.outcome } : {}),
            ...(filters.actorRole ? { actorRole: filters.actorRole } : {}),
            ...(filters.fromDate ? { fromDate: filters.fromDate } : {}),
            ...(filters.toDate ? { toDate: filters.toDate } : {}),
          },
        });
        if (!cancelled) {
          setError("");
          setLogs(data.data?.logs || []);
          setSummary(
            data.data?.summary || {
              total: 0,
              success: 0,
              failure: 0,
              denied: 0,
            }
          );
          setPagination(
            data.data?.pagination || { page: 1, pages: 1, total: 0 }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load audit logs");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filters]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      setError("");
      const response = await api.get("/audit/export", {
        params: {
          ...(filters.search ? { search: filters.search } : {}),
          ...(filters.module ? { module: filters.module } : {}),
          ...(filters.outcome ? { outcome: filters.outcome } : {}),
          ...(filters.actorRole ? { actorRole: filters.actorRole } : {}),
          ...(filters.fromDate ? { fromDate: filters.fromDate } : {}),
          ...(filters.toDate ? { toDate: filters.toDate } : {}),
        },
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `nidhi-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to export audit logs");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Logs & Compliance Trail"
        subtitle="Immutable chronological record of authentication, RBAC denials, and core banking mutations."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchLogs(pagination.page)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>

            {canExport && (
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Download size={14} />
                Export CSV
              </button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Matching Events
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-slate-900 tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Success
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-emerald-700 tabular-nums">
            {summary.success}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Failures / Validation
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-amber-700 tabular-nums">
            {summary.failure}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Security / Denied
          </p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-red-700 tabular-nums">
            {summary.denied}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 border-b border-slate-200 bg-slate-50/70 p-3.5">
          <div className="relative lg:col-span-2">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={filters.search}
              onChange={(e) =>
                setFilters((p) => ({ ...p, search: e.target.value }))
              }
              placeholder="Search actor, action, path, target ID..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs outline-none focus:border-blue-900"
            />
          </div>

          <select
            value={filters.module}
            onChange={(e) => setFilters((p) => ({ ...p, module: e.target.value }))}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs capitalize outline-none focus:border-blue-900"
          >
            <option value="">All Modules</option>
            {MODULES.map((m) => (
              <option key={m} value={m}>
                {m.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <select
            value={filters.outcome}
            onChange={(e) =>
              setFilters((p) => ({ ...p, outcome: e.target.value }))
            }
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
          >
            <option value="">All Outcomes</option>
            <option value="success">Success</option>
            <option value="failure">Failure</option>
            <option value="denied">Denied</option>
          </select>

          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) =>
              setFilters((p) => ({ ...p, fromDate: e.target.value }))
            }
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
            title="From Date"
          />

          <input
            type="date"
            value={filters.toDate}
            onChange={(e) =>
              setFilters((p) => ({ ...p, toDate: e.target.value }))
            }
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
            title="To Date"
          />
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading audit trail...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No audit events found.
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Module</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Summary</th>
                <th className="px-4 py-2.5">Outcome</th>
                <th className="px-4 py-2.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString("en-IN")
                      : "-"}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-slate-900">
                      {log.actorName || "Anonymous"}
                    </p>
                    <p className="text-[11px] text-slate-500 capitalize">
                      {log.actorRole?.replaceAll("_", " ")}{" "}
                      {log.actorEmployeeId ? `• ${log.actorEmployeeId}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-2.5 capitalize text-slate-700">
                    {log.module?.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-blue-900">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-700 max-w-xs truncate">
                    {log.summary}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      status={log.outcome}
                      label={`${log.outcome} (${log.statusCode})`}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedLog(log)}
                      className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-blue-900 hover:bg-blue-50"
                      title="Inspect event details"
                    >
                      <Eye size={14} />
                    </button>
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
          label="events"
          disabled={loading}
          onPageChange={fetchLogs}
        />
      </div>

      {selectedLog && (
        <SideDrawer
          variant="center"
          maxWidth="max-w-2xl"
          title="Audit Event Details"
          subtitle={selectedLog.action}
          onClose={() => setSelectedLog(null)}
        >
          <AuditLogDetails
            log={selectedLog}
            onClose={() => setSelectedLog(null)}
          />
        </SideDrawer>
      )}
    </div>
  );
}
