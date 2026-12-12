import { useCallback, useEffect, useState } from "react";
import { Download, Eye, RefreshCw, Search, X } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import AuditLogDetails from "../components/audit/AuditLogDetails";

const outcomeStyles = {
  success: "bg-green-100 text-green-700",
  failure: "bg-amber-100 text-amber-800",
  denied: "bg-red-100 text-red-700",
};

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Audit Logs & Compliance Trail
          </h1>
          <p className="text-sm text-gray-500">
            Immutable chronological record of authentication, RBAC denials, and core banking mutations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchLogs(pagination.page)}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canExport && (
            <button
              disabled={exporting}
              onClick={handleExportCsv}
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Download size={16} />
              Export CSV
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-gray-500">Matching Events</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{summary.total}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-gray-500">Success</p>
          <p className="mt-1 text-2xl font-bold text-green-700">{summary.success}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-gray-500">Failures / Validation</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{summary.failure}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-gray-500">Security / Access Denied</p>
          <p className="mt-1 text-2xl font-bold text-red-700">{summary.denied}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 rounded-xl border bg-white p-4">
        <div className="relative lg:col-span-2">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            placeholder="Search actor, action, path, target ID..."
            className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={filters.module}
          onChange={(e) => setFilters((p) => ({ ...p, module: e.target.value }))}
          className="rounded-lg border px-3 py-2 text-sm capitalize"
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
          className="rounded-lg border px-3 py-2 text-sm"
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
          className="rounded-lg border px-3 py-2 text-sm"
          title="From Date"
        />

        <input
          type="date"
          value={filters.toDate}
          onChange={(e) =>
            setFilters((p) => ({ ...p, toDate: e.target.value }))
          }
          className="rounded-lg border px-3 py-2 text-sm"
          title="To Date"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading audit trail...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No audit events found.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString("en-IN")
                      : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">
                      {log.actorName || "Anonymous"}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {log.actorRole?.replaceAll("_", " ")}{" "}
                      {log.actorEmployeeId ? `• ${log.actorEmployeeId}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {log.module?.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-900">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700 max-w-xs truncate">
                    {log.summary}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        outcomeStyles[log.outcome] || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {log.outcome} ({log.statusCode})
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelectedLog(log)}
                      className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50"
                      title="Inspect event details"
                    >
                      <Eye size={16} />
                    </button>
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
              onClick={() => fetchLogs(pagination.page - 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.pages}
              onClick={() => fetchLogs(pagination.page + 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl my-8">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">Audit Event Details</h2>
              <button
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <AuditLogDetails
              log={selectedLog}
              onClose={() => setSelectedLog(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
