import { useEffect, useMemo, useState } from "react";
import { FileText, Lock, Search } from "lucide-react";
import api from "../../../lib/api";
import BrandMark from "../../../components/common/BrandMark";
import Pagination from "../../../components/common/Pagination";
import SortHeader from "../../../components/common/SortHeader";
import useTableSort from "../../../hooks/useTableSort";
import { useToast } from "../../../hooks/useToast";
import { StatusBadge } from "./PortalShared";
import { formatDateTime, formatINR } from "./portalUtils";

const STATEMENT_PAGE_SIZE = 25;

const toLocalIsoDate = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const PERIOD_PRESETS = [
  { id: "all", label: "All (Latest)" },
  { id: "1m", label: "Last 1 Month" },
  { id: "3m", label: "Last 3 Months" },
  { id: "6m", label: "Last 6 Months" },
  { id: "1y", label: "Last 1 Year" },
  { id: "fy", label: "Current FY" },
];

const computePresetRange = (presetId) => {
  const today = new Date();
  const to = toLocalIsoDate(today);
  if (presetId === "all") return { from: "", to: "" };

  const start = new Date(today);
  if (presetId === "1m") {
    start.setMonth(start.getMonth() - 1);
  } else if (presetId === "3m") {
    start.setMonth(start.getMonth() - 3);
  } else if (presetId === "6m") {
    start.setMonth(start.getMonth() - 6);
  } else if (presetId === "1y") {
    start.setFullYear(start.getFullYear() - 1);
  } else if (presetId === "fy") {
    const fyStartYear =
      today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
    start.setFullYear(fyStartYear, 3, 1);
  }
  return { from: toLocalIsoDate(start), to };
};

export default function PortalStatementsTab({
  accounts,
  selectedAccountId,
  onSelectAccountId,
  customer,
  refreshTick = 0,
  onError,
}) {
  const toast = useToast();
  const [statement, setStatement] = useState(null);
  const [stmtSearch, setStmtSearch] = useState("");
  const [stmtEntryType, setStmtEntryType] = useState("");
  const [periodPreset, setPeriodPreset] = useState("all");
  const [stmtFromDate, setStmtFromDate] = useState("");
  const [stmtToDate, setStmtToDate] = useState("");
  const [stmtPage, setStmtPage] = useState(1);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState(false);
  const [todayIso] = useState(() => toLocalIsoDate(new Date()));

  const applyPeriodPreset = (presetId) => {
    const { from, to } = computePresetRange(presetId);
    setPeriodPreset(presetId);
    setStmtFromDate(from);
    setStmtToDate(to);
    setStmtPage(1);
  };

  const handleDownloadProtectedPdf = async () => {
    if (!selectedAccountId || downloadingPdf) return;
    try {
      setDownloadingPdf(true);
      onError?.("");
      const { data } = await api.get(
        `/portal/accounts/${selectedAccountId}/statement/pdf`,
        {
          params: {
            ...(stmtSearch.trim() ? { search: stmtSearch.trim() } : {}),
            ...(stmtEntryType ? { entryType: stmtEntryType } : {}),
            ...(stmtFromDate ? { fromDate: stmtFromDate } : {}),
            ...(stmtToDate ? { toDate: stmtToDate } : {}),
          },
          responseType: "blob",
        }
      );

      const blob = new Blob([data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateStamp = new Date().toISOString().slice(0, 10).replaceAll("-", "");
      link.href = url;
      link.download = `Statement_${statement?.account?.accountNumber || "Account"}_${dateStamp}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setPdfNotice(true);
      toast.success("Password-protected statement PDF downloaded.");
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "Unable to download password-protected statement PDF";
      onError?.(msg);
      toast.error(msg);
    } finally {
      setDownloadingPdf(false);
    }
  };

  useEffect(() => {
    if (!selectedAccountId) return;
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get(
          `/portal/accounts/${selectedAccountId}/statement`,
          {
            params: {
              ...(stmtFromDate ? { fromDate: stmtFromDate } : {}),
              ...(stmtToDate ? { toDate: stmtToDate } : {}),
            },
          }
        );
        if (!cancelled) {
          setStatement(data.data);
        }
      } catch (err) {
        if (!cancelled) {
          onError?.(
            err.response?.data?.message || "Unable to load account statement"
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedAccountId, stmtFromDate, stmtToDate, refreshTick, onError]);

  const filteredStatementEntries = useMemo(() => {
    const raw = statement?.entries || [];
    const q = stmtSearch.trim().toLowerCase();
    const fromMs = stmtFromDate
      ? new Date(`${stmtFromDate}T00:00:00`).getTime()
      : null;
    const toMs = stmtToDate
      ? new Date(`${stmtToDate}T23:59:59.999`).getTime()
      : null;

    return raw.filter((entry) => {
      if (stmtEntryType && entry.entryType !== stmtEntryType) return false;
      const entryDateMs = new Date(entry.postedAt || entry.createdAt).getTime();
      if (fromMs !== null && entryDateMs < fromMs) return false;
      if (toMs !== null && entryDateMs > toMs) return false;
      if (q) {
        const ref = String(
          entry.transaction?.referenceNumber || ""
        ).toLowerCase();
        const desc = String(
          entry.transaction?.description ||
            entry.transaction?.transactionType ||
            ""
        ).toLowerCase();
        if (!ref.includes(q) && !desc.includes(q)) return false;
      }
      return true;
    });
  }, [statement, stmtSearch, stmtEntryType, stmtFromDate, stmtToDate]);

  const sortAccessors = useMemo(
    () => ({
      date: (e) => new Date(e.postedAt || e.createdAt).getTime(),
      reference: (e) => e.transaction?.referenceNumber || "",
      description: (e) =>
        e.transaction?.description || e.transaction?.transactionType || "",
      entryType: (e) => e.entryType || "",
      amount: (e) => Number(e.amount || 0),
      runningBalance: (e) => Number(e.runningBalance ?? 0),
    }),
    []
  );

  const {
    sortedRows: sortedStatementEntries,
    sortBy,
    sortDir,
    onSort,
  } = useTableSort(filteredStatementEntries, sortAccessors);

  const totalStatementPages = Math.max(
    1,
    Math.ceil(sortedStatementEntries.length / STATEMENT_PAGE_SIZE)
  );
  const currentStmtPage = Math.min(stmtPage, totalStatementPages);
  const pageStart = (currentStmtPage - 1) * STATEMENT_PAGE_SIZE;
  const pageEnd = pageStart + STATEMENT_PAGE_SIZE;

  const handleSort = (field) => {
    setStmtPage(1);
    onSort(field);
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Account
          </label>
          <select
            value={selectedAccountId}
            onChange={(e) => {
              setStmtPage(1);
              onSelectAccountId(e.target.value);
            }}
            className="rounded border border-slate-300 px-3 py-2 text-sm font-mono"
          >
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>
                {a.accountNumber} ({a.accountType?.replaceAll("_", " ")}) —{" "}
                {formatINR(a.balance)}
              </option>
            ))}
          </select>
        </div>

        {statement?.account && (
          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
            <div>
              <span className="text-slate-500">Ledger: </span>
              <strong className="tabular-nums text-slate-900">
                {formatINR(statement.account.balance)}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Available: </span>
              <strong className="tabular-nums text-blue-900">
                {formatINR(
                  statement.account.availableBalance ?? statement.account.balance
                )}
              </strong>
            </div>
          </div>
        )}
      </div>

      <div className="no-print rounded-lg border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Statement Period:
          </span>
          {PERIOD_PRESETS.map((preset) => {
            const active = periodPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPeriodPreset(preset.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-blue-900 bg-blue-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-2.5 text-slate-400"
            />
            <input
              type="text"
              value={stmtSearch}
              onChange={(e) => {
                setStmtPage(1);
                setStmtSearch(e.target.value);
              }}
              placeholder="Search reference or description..."
              className="w-full rounded border border-slate-300 py-2 pl-9 pr-3 text-xs sm:text-sm"
            />
          </div>

          <select
            value={stmtEntryType}
            onChange={(e) => {
              setStmtPage(1);
              setStmtEntryType(e.target.value);
            }}
            className="rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          >
            <option value="">All Entry Types</option>
            <option value="credit">Credits Only (+)</option>
            <option value="debit">Debits Only (-)</option>
          </select>

          <input
            type="date"
            value={stmtFromDate}
            max={stmtToDate || todayIso}
            onChange={(e) => {
              setPeriodPreset("custom");
              setStmtPage(1);
              setStmtFromDate(e.target.value);
            }}
            title="From date"
            className="rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />

          <input
            type="date"
            value={stmtToDate}
            min={stmtFromDate || undefined}
            max={todayIso}
            onChange={(e) => {
              setPeriodPreset("custom");
              setStmtPage(1);
              setStmtToDate(e.target.value);
            }}
            title="To date"
            className="rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Showing {filteredStatementEntries.length} of{" "}
              {statement?.entries?.length || 0} entries
            </span>
            {(stmtSearch || stmtEntryType || stmtFromDate || stmtToDate) && (
              <button
                type="button"
                onClick={() => {
                  setPeriodPreset("all");
                  setStmtPage(1);
                  setStmtSearch("");
                  setStmtEntryType("");
                  setStmtFromDate("");
                  setStmtToDate("");
                }}
                className="font-medium text-blue-900 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!statement?.account || downloadingPdf}
              onClick={handleDownloadProtectedPdf}
              className="flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              <FileText size={14} />
              {downloadingPdf ? "Generating PDF..." : "Download PDF"}
            </button>
          </div>
        </div>

        <div
          className={`flex items-start justify-between gap-2 rounded-md border px-3 py-2 text-[11px] ${
            pdfNotice
              ? "border-blue-200 bg-blue-50 text-blue-900"
              : "border-slate-200 bg-slate-50/70 text-slate-600"
          }`}
        >
          <span className="flex items-start gap-1.5">
            <Lock size={13} className="mt-0.5 shrink-0 text-blue-900" />
            <span>
              <strong>PDF Statement Password:</strong> First 4 letters of your
              name in UPPERCASE (excluding Mr/Ms/Mrs) + DOB in{" "}
              <span className="font-mono font-semibold">DDMM</span> format (e.g.{" "}
              <span className="font-mono font-semibold">SONI1005</span>).
              {pdfNotice ? " Your protected PDF has been downloaded." : ""}
            </span>
          </span>
          {pdfNotice && (
            <button
              type="button"
              onClick={() => setPdfNotice(false)}
              className="shrink-0 font-medium text-blue-900 hover:underline"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>

      <div
        id="printable-portal-statement"
        className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
      >
        {statement?.account && (
          <div className="hidden print:block border-b border-slate-300 p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <BrandMark className="h-10 w-10 rounded-lg" />
                <div>
                  <p className="text-sm font-bold uppercase tracking-wide text-blue-900">
                    New Utkal Finance Ltd. NetBanking — Account Passbook Statement
                  </p>
                  <p className="text-xs text-slate-600">
                    {customer?.fullName} ({customer?.customerCode})
                  </p>
                </div>
              </div>
              <div className="text-right text-xs text-slate-600">
                <p className="font-mono font-semibold text-slate-900">
                  A/C: {statement.account.accountNumber}
                </p>
                {statement.account.branch?.branchName && (
                  <p>
                    {statement.account.branch.branchName} • IFSC{" "}
                    {statement.account.branch.ifscCode}
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-between text-xs text-slate-700 pt-1">
              <span>
                Closing Balance:{" "}
                <strong>{formatINR(statement.account.balance)}</strong>
              </span>
              <span>
                Period:{" "}
                {stmtFromDate || stmtToDate
                  ? `${stmtFromDate || "Start"} to ${stmtToDate || "Today"}`
                  : "Latest 200 entries"}
              </span>
            </div>
          </div>
        )}

        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">
                <SortHeader
                  label="Date"
                  field="date"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3">
                <SortHeader
                  label="Reference"
                  field="reference"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3">
                <SortHeader
                  label="Description"
                  field="description"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3">
                <SortHeader
                  label="Entry Type"
                  field="entryType"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              </th>
              <th className="px-4 py-3 text-right">
                <SortHeader
                  label="Amount"
                  field="amount"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={handleSort}
                  align="right"
                />
              </th>
              <th className="px-4 py-3 text-right">
                <SortHeader
                  label="Running Balance"
                  field="runningBalance"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={handleSort}
                  align="right"
                />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedStatementEntries.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">
                  {statement?.entries?.length
                    ? "No transactions match the selected filters."
                    : "No ledger transactions posted on this account yet."}
                </td>
              </tr>
            ) : (
              sortedStatementEntries.map((entry, idx) => {
                const inCurrentPage = idx >= pageStart && idx < pageEnd;
                return (
                  <tr
                    key={entry._id}
                    className={
                      inCurrentPage
                        ? "hover:bg-slate-50/70"
                        : "hidden print:table-row hover:bg-slate-50/70"
                    }
                  >
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateTime(entry.postedAt || entry.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {entry.transaction?.referenceNumber || "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-900">
                      {entry.transaction?.description ||
                        entry.transaction?.transactionType ||
                        "-"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={entry.entryType} />
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium tabular-nums ${
                        entry.entryType === "credit"
                          ? "text-emerald-700"
                          : "text-slate-900"
                      }`}
                    >
                      {entry.entryType === "credit" ? "+" : "-"}
                      {formatINR(entry.amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                      {entry.runningBalance !== undefined
                        ? formatINR(entry.runningBalance)
                        : "-"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {sortedStatementEntries.length > 0 && (
          <div className="no-print">
            <Pagination
              page={currentStmtPage}
              totalPages={totalStatementPages}
              total={sortedStatementEntries.length}
              label="entries"
              embedded
              onPageChange={setStmtPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
