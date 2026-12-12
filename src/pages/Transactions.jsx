import { useCallback, useEffect, useState } from "react";
import {
  Download,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import api from "../lib/api";
import {
  formatDateTime,
  formatINR as formatAmount,
} from "../utils/formatters";

const STATUS_BADGES = {
  posted: {
    label: "Posted",
    cls: "bg-emerald-100 text-emerald-800",
  },
  pending_clearing: {
    label: "Pending Clearing",
    cls: "bg-amber-100 text-amber-800",
  },
  pending: {
    label: "Pending",
    cls: "bg-yellow-100 text-yellow-800",
  },
  rejected: {
    label: "Rejected",
    cls: "bg-red-100 text-red-800",
  },
  reversed: {
    label: "Reversed",
    cls: "bg-slate-200 text-slate-700",
  },
};

const CATEGORY_LABELS = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  transfer: "Transfer",
  loan_disbursement: "Loan Disbursement",
  loan_repayment: "Loan EMI",
  fd_opening: "FD Opening",
  fd_maturity: "FD Maturity / Renewal",
  rd_opening: "RD Opening",
  rd_installment: "RD Installment",
  rd_maturity: "RD Maturity",
  interest_credit: "Interest Credit",
  fee_charge: "Bank Charge / Fee",
  account_closure: "Account Closure",
  reversal: "Reversal / Refund",
  other: "Other",
};

const CHANNEL_BADGES = {
  cash: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cheque: "bg-amber-50 text-amber-700 border-amber-200",
  internal: "bg-blue-50 text-blue-700 border-blue-200",
  transfer: "bg-blue-50 text-blue-700 border-blue-200",
  neft: "bg-indigo-50 text-indigo-700 border-indigo-200",
  rtgs: "bg-purple-50 text-purple-700 border-purple-200",
  imps: "bg-cyan-50 text-cyan-700 border-cyan-200",
  upi: "bg-teal-50 text-teal-700 border-teal-200",
  system: "bg-slate-100 text-slate-700 border-slate-200",
};

const INITIAL_FILTERS = {
  search: "",
  category: "",
  channel: "",
  status: "",
  fromDate: "",
  toDate: "",
};

const formatDate = (date) => formatDateTime(date, "—");

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    totalCreditAmount: 0,
    totalDebitAmount: 0,
    totalTransferAmount: 0,
    reversedCount: 0,
    pendingClearingCount: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const loadTransactions = useCallback(
    async (page = 1, activeFilters = filters) => {
      await Promise.resolve();
      setLoading(true);
      setError("");

      try {
        const params = {
          page,
          limit: 15,
        };
        for (const [k, v] of Object.entries(activeFilters)) {
          if (v) params[k] = v;
        }

        const response = await api.get("/transactions", { params });
        setTransactions(response.data.data || []);
        if (response.data.summary) {
          setSummary(response.data.summary);
        }
        setPagination(
          response.data.pagination || {
            page: 1,
            totalPages: 1,
            total: 0,
          }
        );
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load transactions"
        );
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
        const params = {
          page: 1,
          limit: 15,
        };
        for (const [k, v] of Object.entries(filters)) {
          if (v) params[k] = v;
        }
        const response = await api.get("/transactions", { params });
        if (!cancelled) {
          setError("");
          setTransactions(response.data.data || []);
          if (response.data.summary) {
            setSummary(response.data.summary);
          }
          setPagination(
            response.data.pagination || {
              page: 1,
              totalPages: 1,
              total: 0,
            }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load transactions"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filters]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      setError("");
      const params = {};
      for (const [k, v] of Object.entries(filters)) {
        if (v) params[k] = v;
      }
      const response = await api.get("/transactions/export", {
        params,
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `master-transaction-log-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to export CSV ledger log"
      );
    } finally {
      setExporting(false);
    }
  };

  const handleViewDetails = async (id) => {
    try {
      const response = await api.get(`/transactions/${id}`);
      setSelectedTransaction(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load transaction details"
      );
    }
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-5">
      {/* Header: Audit & Inquiry only (no teller origination buttons) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Master Transaction Journal
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Immutable Core Banking audit log across Teller, Clearing, Loans, and Term Deposits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || loading}
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <Download size={16} />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>

          <button
            type="button"
            onClick={() => loadTransactions(pagination.page || 1, filters)}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg bg-blue-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Compact Ledger Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Matched Entries</p>
          <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
            {summary.totalCount}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            {summary.pendingClearingCount} clearing • {summary.reversedCount} reversed
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Credits / Inflows</p>
          <p className="mt-1 text-xl font-bold text-emerald-700 tabular-nums">
            {formatAmount(summary.totalCreditAmount)}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">Posted deposit credits</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Debits / Outflows</p>
          <p className="mt-1 text-xl font-bold text-rose-700 tabular-nums">
            {formatAmount(summary.totalDebitAmount)}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">Withdrawals & outward rails</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Internal Transfers</p>
          <p className="mt-1 text-xl font-bold text-blue-900 tabular-nums">
            {formatAmount(summary.totalTransferAmount)}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">Book-to-book settlements</p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-lg border border-gray-300 px-3">
            <Search size={16} className="text-gray-400 shrink-0" />
            <input
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search reference #, UTR, account #, or description..."
              className="w-full py-2 text-sm outline-none"
            />
          </div>

          <select
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            name="channel"
            value={filters.channel}
            onChange={handleFilterChange}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All Channels</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="internal">Internal</option>
            <option value="neft">NEFT</option>
            <option value="rtgs">RTGS</option>
            <option value="imps">IMPS</option>
            <option value="upi">UPI</option>
            <option value="system">System / Auto</option>
          </select>

          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All Ledger States</option>
            <option value="posted">Posted</option>
            <option value="pending_clearing">Pending Clearing</option>
            <option value="pending">Pending Approval</option>
            <option value="rejected">Rejected</option>
            <option value="reversed">Reversed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
            <span className="font-medium">Posting Date Range:</span>
            <input
              type="date"
              name="fromDate"
              value={filters.fromDate}
              onChange={handleFilterChange}
              className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700"
            />
            <span>to</span>
            <input
              type="date"
              name="toDate"
              value={filters.toDate}
              onChange={handleFilterChange}
              className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              <RotateCcw size={13} />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Transactions table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-600">
            <tr>
              <th className="px-4 py-3">Reference & Narration</th>
              <th className="px-4 py-3">Category & Channel</th>
              <th className="px-4 py-3">Source (DR)</th>
              <th className="px-4 py-3">Destination (CR)</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Ledger Status</th>
              <th className="px-4 py-3">Posting / Value Date</th>
              <th className="px-4 py-3">Branch</th>
              <th className="px-4 py-3 text-center">Audit</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan="9" className="px-4 py-10 text-center text-gray-500">
                  Loading ledger entries...
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan="9" className="px-4 py-10 text-center text-gray-500">
                  No matching ledger entries found.
                </td>
              </tr>
            ) : (
              transactions.map((tx) => {
                const statusMeta = STATUS_BADGES[tx.displayStatus] || {
                  label: tx.displayStatus || tx.status,
                  cls: "bg-gray-100 text-gray-700",
                };
                const channelKey = (tx.channel || "system").toLowerCase();
                const channelCls =
                  CHANNEL_BADGES[channelKey] || CHANNEL_BADGES.system;
                const categoryLabel =
                  CATEGORY_LABELS[tx.displayCategory] ||
                  tx.displayCategory ||
                  tx.transactionType;

                const isCredit = tx.transactionType === "deposit";
                const isDebit = tx.transactionType === "withdrawal";
                const flowBadge = isCredit
                  ? { tag: "CR", cls: "bg-emerald-50 text-emerald-700" }
                  : isDebit
                    ? { tag: "DR", cls: "bg-rose-50 text-rose-700" }
                    : { tag: "TRF", cls: "bg-blue-50 text-blue-700" };

                const hasFromAccount = Boolean(tx.fromAccount?.accountNumber);
                const hasToAccount = Boolean(tx.toAccount?.accountNumber);

                return (
                  <tr key={tx._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 max-w-[240px]">
                      <div className="font-mono text-xs font-semibold text-gray-900">
                        {tx.referenceNumber}
                      </div>
                      {tx.description && (
                        <p className="mt-0.5 truncate text-xs text-gray-500" title={tx.description}>
                          {tx.description}
                        </p>
                      )}
                      {tx.utrNumber && (
                        <p className="mt-0.5 font-mono text-[11px] text-indigo-700">
                          UTR: {tx.utrNumber}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 text-xs">
                        {categoryLabel}
                      </div>
                      <span
                        className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${channelCls}`}
                      >
                        {channelKey}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={
                          hasFromAccount
                            ? "font-mono text-xs font-medium text-gray-900"
                            : tx.displaySource === "Unlinked Legacy Entry"
                              ? "text-xs italic text-amber-700"
                              : "text-xs text-slate-600"
                        }
                      >
                        {tx.displaySource}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={
                          hasToAccount
                            ? "font-mono text-xs font-medium text-gray-900"
                            : "text-xs text-slate-600"
                        }
                      >
                        {tx.displayDestination}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${flowBadge.cls}`}
                        >
                          {flowBadge.tag}
                        </span>
                        <span className="font-semibold text-gray-900 tabular-nums">
                          {formatAmount(tx.amount)}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${statusMeta.cls}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs text-gray-700 whitespace-nowrap">
                      <div>{formatDate(tx.createdAt)}</div>
                      {tx.displayStatus === "pending_clearing" ? (
                        <div className="text-[11px] text-amber-700">
                          Val: Pending Clearing
                        </div>
                      ) : (
                        tx.valueDate && (
                          <div className="text-[11px] text-gray-400">
                            Val: {formatDate(tx.valueDate)}
                          </div>
                        )
                      )}
                    </td>

                    <td className="px-4 py-3 text-xs font-mono text-gray-600">
                      {tx.displayBranch?.branchCode || "—"}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleViewDetails(tx._id)}
                        className="rounded-lg border border-gray-200 p-1.5 text-blue-800 hover:bg-blue-50"
                        title="Inspect Transaction & GL Journal"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Showing page {pagination.page || 1} of {pagination.totalPages || 1} ({pagination.total || 0} total records)
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading || pagination.page <= 1}
            onClick={() => loadTransactions(pagination.page - 1, filters)}
            className="rounded-lg border bg-white px-3.5 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-40"
          >
            Previous
          </button>

          <button
            type="button"
            disabled={loading || pagination.page >= pagination.totalPages}
            onClick={() => loadTransactions(pagination.page + 1, filters)}
            className="rounded-lg border bg-white px-3.5 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {/* Transaction + GL Journal Audit Modal */}
      {selectedTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Transaction & GL Audit Voucher
                </h2>
                <p className="font-mono text-xs text-gray-500">
                  {selectedTransaction.referenceNumber}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                className="rounded-lg p-1.5 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <Detail
                label="Category"
                value={
                  CATEGORY_LABELS[selectedTransaction.displayCategory] ||
                  selectedTransaction.displayCategory
                }
              />
              <Detail
                label="Channel / Rail"
                value={(selectedTransaction.channel || "system").toUpperCase()}
              />
              <Detail
                label="Amount"
                value={formatAmount(selectedTransaction.amount)}
              />
              <Detail
                label="Ledger Status"
                value={
                  STATUS_BADGES[selectedTransaction.displayStatus]?.label ||
                  selectedTransaction.displayStatus
                }
              />
              <Detail
                label="Source (DR)"
                value={selectedTransaction.displaySource || "—"}
              />
              <Detail
                label="Destination (CR)"
                value={selectedTransaction.displayDestination || "—"}
              />
              <Detail
                label="Settlement GL Code"
                value={selectedTransaction.settlementGlCode || "—"}
              />
              <Detail
                label="UTR / Clearing Ref"
                value={selectedTransaction.utrNumber || "—"}
              />
              <Detail
                label="Branch"
                value={
                  selectedTransaction.displayBranch
                    ? `${selectedTransaction.displayBranch.branchName} (${selectedTransaction.displayBranch.branchCode})`
                    : "—"
                }
              />
              <Detail
                label="Value Date"
                value={
                  selectedTransaction.displayStatus === "pending_clearing"
                    ? "Pending Clearing"
                    : formatDate(selectedTransaction.valueDate)
                }
              />
              <Detail
                label="Maker (Initiated By)"
                value={selectedTransaction.initiatedBy?.name || "—"}
              />
              <Detail
                label="Checker (Approved By)"
                value={selectedTransaction.approvedBy?.name || "—"}
              />
              {selectedTransaction.rejectedBy && (
                <Detail
                  label="Rejected By"
                  value={selectedTransaction.rejectedBy.name}
                />
              )}
              {selectedTransaction.rejectionReason && (
                <Detail
                  label="Rejection Reason"
                  value={selectedTransaction.rejectionReason}
                />
              )}
              <Detail
                label="Posting Timestamp"
                value={formatDate(selectedTransaction.createdAt)}
              />
              <Detail
                label="Narration"
                value={selectedTransaction.description || "—"}
              />
            </div>

            {/* Customer Sub-Ledger Legs */}
            {Array.isArray(selectedTransaction.ledgerEntries) &&
              selectedTransaction.ledgerEntries.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                    Customer Sub-Ledger Postings
                  </h3>
                  <div className="overflow-hidden rounded-lg border border-gray-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-3 py-2">Account</th>
                          <th className="px-3 py-2">Dr / Cr</th>
                          <th className="px-3 py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {selectedTransaction.ledgerEntries.map((le) => (
                          <tr key={le._id}>
                            <td className="px-3 py-2 font-mono font-medium">
                              {le.account?.accountNumber || "-"}
                            </td>
                            <td className="px-3 py-2 uppercase font-semibold">
                              <span
                                className={
                                  le.entryType === "credit"
                                    ? "text-emerald-700"
                                    : "text-rose-700"
                                }
                              >
                                {le.entryType}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums">
                              {formatAmount(le.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            {/* GL Double-Entry Journal Legs */}
            {selectedTransaction.journalEntry && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                    General Ledger Double-Entry Journal
                  </h3>
                  <span className="font-mono text-xs text-blue-900">
                    {selectedTransaction.journalEntry.journalNumber}
                  </span>
                </div>
                <div className="overflow-hidden rounded-lg border border-gray-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-3 py-2">GL Account</th>
                        <th className="px-3 py-2 text-right">Debit</th>
                        <th className="px-3 py-2 text-right">Credit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {(selectedTransaction.journalEntry.lines || []).map(
                        (line, idx) => (
                          <tr key={`${line.glAccount?._id || idx}-${line.entryType}`}>
                            <td className="px-3 py-2">
                              <span className="font-mono font-semibold text-gray-800">
                                {line.glAccount?.code || "-"}
                              </span>{" "}
                              <span className="text-gray-600">
                                {line.glAccount?.name || ""}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right font-medium text-rose-700 tabular-nums">
                              {line.entryType === "debit"
                                ? formatAmount((line.amountPaise || 0) / 100)
                                : "—"}
                            </td>
                            <td className="px-3 py-2 text-right font-medium text-emerald-700 tabular-nums">
                              {line.entryType === "credit"
                                ? formatAmount((line.amountPaise || 0) / 100)
                                : "—"}
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const Detail = ({ label, value }) => (
  <div className="border-b border-gray-100 pb-2">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="mt-0.5 font-medium text-gray-900 break-words">{value}</p>
  </div>
);

export default Transactions;
