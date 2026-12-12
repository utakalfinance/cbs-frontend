import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import SpreadMarginReport from "../components/reports/SpreadMarginReport";
import { formatINR } from "../utils/formatters";

const TABS = [
  { id: "summary", label: "Executive Summary" },
  { id: "transactions", label: "Transactions" },
  { id: "term_deposits", label: "FD & RD Portfolio" },
  { id: "loans", label: "Loan Portfolio & Overdue" },
  { id: "financials", label: "P&L & Balance Sheet" },
  { id: "spread", label: "Spread & Unit Economics" },
];

export default function Reports() {
  const { can } = usePermission();
  const canExport = can("reports.export");

  const [activeTab, setActiveTab] = useState("summary");
  const [dateRange, setDateRange] = useState({ fromDate: "", toDate: "" });
  const [asOfDate, setAsOfDate] = useState("");
  const [txFilters, setTxFilters] = useState({ transactionType: "", status: "" });
  const [tdStatus, setTdStatus] = useState("");
  const [loanFilters, setLoanFilters] = useState({ loanType: "", status: "" });

  const [summary, setSummary] = useState(null);
  const [txReport, setTxReport] = useState({
    rows: [],
    summary: [],
    pagination: { page: 1, pages: 1, total: 0 },
  });
  const [tdReport, setTdReport] = useState({
    fixedDeposits: [],
    recurringDeposits: [],
    metrics: {},
  });
  const [loanReport, setLoanReport] = useState({
    loans: [],
    byType: [],
    overdueLoans: [],
  });
  const [financials, setFinancials] = useState(null);
  const [spreadReport, setSpreadReport] = useState(null);

  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const loadActiveTab = useCallback(
    async (txPage = 1) => {
      try {
        setLoading(true);
        setError("");

        const baseParams = {
          ...(dateRange.fromDate ? { fromDate: dateRange.fromDate } : {}),
          ...(dateRange.toDate ? { toDate: dateRange.toDate } : {}),
        };

        if (activeTab === "summary") {
          const { data } = await api.get("/reports/summary", { params: baseParams });
          setSummary(data.data);
        } else if (activeTab === "transactions") {
          const { data } = await api.get("/reports/transactions", {
            params: {
              ...baseParams,
              ...(txFilters.transactionType
                ? { transactionType: txFilters.transactionType }
                : {}),
              ...(txFilters.status ? { status: txFilters.status } : {}),
              page: txPage,
              limit: 15,
            },
          });
          setTxReport(data.data);
        } else if (activeTab === "term_deposits") {
          const { data } = await api.get("/reports/term-deposits", {
            params: {
              ...baseParams,
              ...(tdStatus ? { status: tdStatus } : {}),
            },
          });
          setTdReport(data.data);
        } else if (activeTab === "loans") {
          const { data } = await api.get("/reports/loans", {
            params: {
              ...baseParams,
              ...(loanFilters.loanType ? { loanType: loanFilters.loanType } : {}),
              ...(loanFilters.status ? { status: loanFilters.status } : {}),
            },
          });
          setLoanReport(data.data);
        } else if (activeTab === "financials") {
          const { data } = await api.get("/reports/financial-statements", {
            params: asOfDate ? { asOfDate } : {},
          });
          setFinancials(data.data);
        } else if (activeTab === "spread") {
          const { data } = await api.get("/reports/spread-margin");
          setSpreadReport(data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load report");
      } finally {
        setLoading(false);
      }
    },
    [activeTab, dateRange, txFilters, tdStatus, loanFilters, asOfDate]
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const baseParams = {
          ...(dateRange.fromDate ? { fromDate: dateRange.fromDate } : {}),
          ...(dateRange.toDate ? { toDate: dateRange.toDate } : {}),
        };

        if (activeTab === "summary") {
          const { data } = await api.get("/reports/summary", {
            params: baseParams,
          });
          if (!cancelled) setSummary(data.data);
        } else if (activeTab === "transactions") {
          const { data } = await api.get("/reports/transactions", {
            params: {
              ...baseParams,
              ...(txFilters.transactionType
                ? { transactionType: txFilters.transactionType }
                : {}),
              ...(txFilters.status ? { status: txFilters.status } : {}),
              page: 1,
              limit: 15,
            },
          });
          if (!cancelled) setTxReport(data.data);
        } else if (activeTab === "term_deposits") {
          const { data } = await api.get("/reports/term-deposits", {
            params: {
              ...baseParams,
              ...(tdStatus ? { status: tdStatus } : {}),
            },
          });
          if (!cancelled) setTdReport(data.data);
        } else if (activeTab === "loans") {
          const { data } = await api.get("/reports/loans", {
            params: {
              ...baseParams,
              ...(loanFilters.loanType
                ? { loanType: loanFilters.loanType }
                : {}),
              ...(loanFilters.status ? { status: loanFilters.status } : {}),
            },
          });
          if (!cancelled) setLoanReport(data.data);
        } else if (activeTab === "financials") {
          const { data } = await api.get("/reports/financial-statements", {
            params: asOfDate ? { asOfDate } : {},
          });
          if (!cancelled) setFinancials(data.data);
        } else if (activeTab === "spread") {
          const { data } = await api.get("/reports/spread-margin");
          if (!cancelled) setSpreadReport(data.data);
        }

        if (!cancelled) setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load report");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTab, dateRange, txFilters, tdStatus, loanFilters, asOfDate]);

  const handleExportCsv = async (reportType) => {
    try {
      setExporting(true);
      setError("");
      const params = {
        ...(dateRange.fromDate ? { fromDate: dateRange.fromDate } : {}),
        ...(dateRange.toDate ? { toDate: dateRange.toDate } : {}),
        ...(reportType === "transactions" ? txFilters : {}),
        ...(reportType === "term-deposits" && tdStatus ? { status: tdStatus } : {}),
        ...(reportType === "loans" ? loanFilters : {}),
        ...(reportType === "trial-balance" && asOfDate ? { asOfDate } : {}),
      };

      const response = await api.get(`/reports/export/${reportType}`, {
        params,
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `nidhi-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to export CSV");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Reports & Analytics
          </h1>
          <p className="text-sm text-gray-500">
            Bank-wide operational KPIs, portfolios, cashflows, and financial statements.
          </p>
        </div>

        <button
          onClick={() => loadActiveTab(1)}
          className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === tab.id
                ? "bg-blue-900 text-white"
                : "bg-white border text-gray-700 hover:bg-blue-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab !== "financials" && activeTab !== "spread" ? (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={dateRange.fromDate}
              onChange={(e) =>
                setDateRange((p) => ({ ...p, fromDate: e.target.value }))
              }
              className="rounded-lg border px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={dateRange.toDate}
              onChange={(e) =>
                setDateRange((p) => ({ ...p, toDate: e.target.value }))
              }
              className="rounded-lg border px-3 py-1.5 text-sm"
            />
          </div>
          {(dateRange.fromDate || dateRange.toDate) && (
            <button
              onClick={() => setDateRange({ fromDate: "", toDate: "" })}
              className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Clear Dates
            </button>
          )}
        </div>
      ) : activeTab === "financials" ? (
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border bg-white p-4">
          <div className="flex items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                As Of Date
              </label>
              <input
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="rounded-lg border px-3 py-1.5 text-sm"
              />
            </div>
            {asOfDate && (
              <button
                onClick={() => setAsOfDate("")}
                className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
              >
                All Time
              </button>
            )}
          </div>

          {canExport && (
            <button
              disabled={exporting}
              onClick={() => handleExportCsv("trial-balance")}
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Download size={15} />
              Export Trial Balance CSV
            </button>
          )}
        </div>
      ) : null}

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">
          Generating report...
        </div>
      ) : (
        <>
          {activeTab === "summary" && summary && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs text-gray-500">Customers (KYC Verified)</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    {summary.customers?.total || 0}
                  </p>
                  <p className="text-xs text-green-700 mt-1">
                    {summary.customers?.kycVerified || 0} verified •{" "}
                    {summary.customers?.kycPending || 0} pending
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs text-gray-500">Net Ledger Savings Holdings</p>
                  <p className="mt-1 text-2xl font-bold text-blue-900">
                    {formatINR(summary.ledger?.netCustomerHoldings?.rupees)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary.accounts?.active || 0} active / {summary.accounts?.total || 0} accounts
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs text-gray-500">Outstanding Loan Book</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    {formatINR(summary.loans?.outstandingPrincipal?.rupees)}
                  </p>
                  <p className="text-xs text-amber-700 mt-1">
                    {summary.loans?.overdue?.overdueInstallments || 0} overdue EMIs (
                    {formatINR(summary.loans?.overdue?.overdueAmount?.rupees)})
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs text-gray-500">Pending Approval Queue</p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {summary.pendingQueue?.total || 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary.organization?.activeBranches || 0} branches •{" "}
                    {summary.organization?.activeStaff || 0} staff
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border bg-white p-5">
                  <h3 className="text-sm font-semibold text-gray-800">
                    Approved Deposits
                  </h3>
                  <p className="mt-2 text-xl font-bold text-green-700">
                    {formatINR(summary.cashflow?.deposits?.rupees)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary.cashflow?.deposits?.count || 0} transactions
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-5">
                  <h3 className="text-sm font-semibold text-gray-800">
                    Approved Withdrawals
                  </h3>
                  <p className="mt-2 text-xl font-bold text-red-700">
                    {formatINR(summary.cashflow?.withdrawals?.rupees)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary.cashflow?.withdrawals?.count || 0} transactions
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-5">
                  <h3 className="text-sm font-semibold text-gray-800">
                    Approved Transfers
                  </h3>
                  <p className="mt-2 text-xl font-bold text-blue-800">
                    {formatINR(summary.cashflow?.transfers?.rupees)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary.cashflow?.transfers?.count || 0} transactions
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border bg-white p-5 space-y-2 text-sm">
                  <h3 className="font-semibold text-gray-800">
                    Term Deposits Portfolio
                  </h3>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Active Fixed Deposits ({summary.termDeposits?.activeFdCount || 0})</span>
                    <span className="font-medium">
                      {formatINR(summary.termDeposits?.activeFdPrincipal?.rupees)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">FD Maturity Commitment</span>
                    <span className="font-medium">
                      {formatINR(summary.termDeposits?.activeFdMaturityValue?.rupees)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Active Recurring Deposits ({summary.termDeposits?.activeRdCount || 0})</span>
                    <span className="font-medium">
                      {formatINR(summary.termDeposits?.rdTotalCollected?.rupees)} collected
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border bg-white p-5 space-y-2 text-sm">
                  <h3 className="font-semibold text-gray-800">
                    Loan Collections (Period)
                  </h3>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Collected ({summary.loans?.repaymentsInPeriod?.count || 0} EMIs)</span>
                    <span className="font-medium text-green-700">
                      {formatINR(summary.loans?.repaymentsInPeriod?.total?.rupees)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Principal Recovered</span>
                    <span className="font-medium">
                      {formatINR(summary.loans?.repaymentsInPeriod?.principal?.rupees)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Interest & Penalty Collected</span>
                    <span className="font-medium">
                      {formatINR(
                        (summary.loans?.repaymentsInPeriod?.interest?.rupees || 0) +
                          (summary.loans?.repaymentsInPeriod?.penalty?.rupees || 0)
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "transactions" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
                <div className="flex flex-wrap gap-3">
                  <select
                    value={txFilters.transactionType}
                    onChange={(e) =>
                      setTxFilters((p) => ({ ...p, transactionType: e.target.value }))
                    }
                    className="rounded-lg border px-3 py-1.5 text-sm"
                  >
                    <option value="">All Types</option>
                    <option value="deposit">Deposit</option>
                    <option value="withdrawal">Withdrawal</option>
                    <option value="transfer">Transfer</option>
                  </select>

                  <select
                    value={txFilters.status}
                    onChange={(e) =>
                      setTxFilters((p) => ({ ...p, status: e.target.value }))
                    }
                    className="rounded-lg border px-3 py-1.5 text-sm"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="reversed">Reversed</option>
                  </select>
                </div>

                {canExport && (
                  <button
                    disabled={exporting}
                    onClick={() => handleExportCsv("transactions")}
                    className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Download size={15} />
                    Export CSV
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">From Account</th>
                      <th className="px-4 py-3">To Account</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(txReport.rows || []).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-gray-500">
                          No transactions match the selected filters.
                        </td>
                      </tr>
                    ) : (
                      txReport.rows.map((tx) => (
                        <tr key={tx._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono text-xs">
                            {tx.referenceNumber}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            {tx.transactionType}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {tx.fromAccount?.accountNumber || "-"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {tx.toAccount?.accountNumber || "-"}
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {formatINR((tx.amountPaise || 0) / 100)}
                          </td>
                          <td className="px-4 py-3 capitalize">{tx.status}</td>
                          <td className="px-4 py-3 text-xs text-gray-500">
                            {tx.createdAt
                              ? new Date(tx.createdAt).toLocaleDateString("en-IN")
                              : "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {txReport.pagination?.pages > 1 && (
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>
                    Page {txReport.pagination.page} of {txReport.pagination.pages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={txReport.pagination.page <= 1}
                      onClick={() => loadActiveTab(txReport.pagination.page - 1)}
                      className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      disabled={txReport.pagination.page >= txReport.pagination.pages}
                      onClick={() => loadActiveTab(txReport.pagination.page + 1)}
                      className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "term_deposits" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
                <div className="flex items-center gap-3">
                  <select
                    value={tdStatus}
                    onChange={(e) => setTdStatus(e.target.value)}
                    className="rounded-lg border px-3 py-1.5 text-sm"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="matured">Matured</option>
                    <option value="premature_closed">Premature Closed</option>
                    <option value="renewed">Renewed</option>
                  </select>
                  <span className="text-xs text-gray-600">
                    Upcoming FD maturities (30 days):{" "}
                    <strong>
                      {tdReport.metrics?.upcomingFdMaturitiesNext30Days || 0}
                    </strong>
                  </span>
                </div>

                {canExport && (
                  <button
                    disabled={exporting}
                    onClick={() => handleExportCsv("term-deposits")}
                    className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Download size={15} />
                    Export CSV
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border bg-white">
                <div className="border-b px-4 py-3 font-semibold text-sm text-gray-800">
                  Fixed Deposits ({tdReport.fixedDeposits?.length || 0})
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">FD Number</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Principal</th>
                      <th className="px-4 py-3">Rate / Tenure</th>
                      <th className="px-4 py-3">Maturity</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(tdReport.fixedDeposits || []).map((fd) => (
                      <tr key={fd._id}>
                        <td className="px-4 py-3 font-mono text-xs">
                          {fd.fdNumber}
                        </td>
                        <td className="px-4 py-3">
                          {fd.customer?.fullName || "-"}
                        </td>
                        <td className="px-4 py-3">
                          {formatINR((fd.principalPaise || 0) / 100)}
                        </td>
                        <td className="px-4 py-3">
                          {fd.interestRate}% / {fd.tenureMonths}m
                        </td>
                        <td className="px-4 py-3">
                          {formatINR((fd.maturityAmountPaise || 0) / 100)} (
                          {fd.maturityDate
                            ? new Date(fd.maturityDate).toLocaleDateString("en-IN")
                            : "-"}
                          )
                        </td>
                        <td className="px-4 py-3 capitalize">
                          {fd.status?.replaceAll("_", " ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-xl border bg-white">
                <div className="border-b px-4 py-3 font-semibold text-sm text-gray-800">
                  Recurring Deposits ({tdReport.recurringDeposits?.length || 0})
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">RD Number</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Monthly Installment</th>
                      <th className="px-4 py-3">Paid / Tenure</th>
                      <th className="px-4 py-3">Total Collected</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(tdReport.recurringDeposits || []).map((rd) => (
                      <tr key={rd._id}>
                        <td className="px-4 py-3 font-mono text-xs">
                          {rd.rdNumber}
                        </td>
                        <td className="px-4 py-3">
                          {rd.customer?.fullName || "-"}
                        </td>
                        <td className="px-4 py-3">
                          {formatINR((rd.monthlyInstallmentPaise || 0) / 100)}
                        </td>
                        <td className="px-4 py-3">
                          {rd.paidInstallmentsCount || 0} / {rd.tenureMonths}m
                        </td>
                        <td className="px-4 py-3">
                          {formatINR(rd.totalDeposited)}
                        </td>
                        <td className="px-4 py-3 capitalize">
                          {rd.status?.replaceAll("_", " ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "loans" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
                <div className="flex flex-wrap gap-3">
                  <select
                    value={loanFilters.loanType}
                    onChange={(e) =>
                      setLoanFilters((p) => ({ ...p, loanType: e.target.value }))
                    }
                    className="rounded-lg border px-3 py-1.5 text-sm"
                  >
                    <option value="">All Loan Types</option>
                    <option value="personal">Personal</option>
                    <option value="group">Group</option>
                    <option value="business">Business</option>
                  </select>

                  <select
                    value={loanFilters.status}
                    onChange={(e) =>
                      setLoanFilters((p) => ({ ...p, status: e.target.value }))
                    }
                    className="rounded-lg border px-3 py-1.5 text-sm"
                  >
                    <option value="">All Statuses</option>
                    <option value="applied">Applied</option>
                    <option value="approved">Approved</option>
                    <option value="disbursed">Disbursed</option>
                    <option value="closed">Closed</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                {canExport && (
                  <button
                    disabled={exporting}
                    onClick={() => handleExportCsv("loans")}
                    className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Download size={15} />
                    Export CSV
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Loan No</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Principal</th>
                      <th className="px-4 py-3">Outstanding</th>
                      <th className="px-4 py-3">Overdue EMIs</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(loanReport.loans || []).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-gray-500">
                          No loans found for the selected filters.
                        </td>
                      </tr>
                    ) : (
                      loanReport.loans.map((loan) => (
                        <tr key={loan._id}>
                          <td className="px-4 py-3 font-mono text-xs">
                            {loan.loanNumber}
                          </td>
                          <td className="px-4 py-3">
                            {loan.customer?.fullName || "-"}
                          </td>
                          <td className="px-4 py-3 capitalize">{loan.loanType}</td>
                          <td className="px-4 py-3">
                            {formatINR((loan.principalPaise || 0) / 100)}
                          </td>
                          <td className="px-4 py-3">
                            {formatINR((loan.outstandingPrincipalPaise || 0) / 100)}
                          </td>
                          <td className="px-4 py-3">
                            {loan.overdueInstallmentsCount > 0 ? (
                              <span className="font-medium text-red-700">
                                {loan.overdueInstallmentsCount} (
                                {formatINR(loan.overdueAmount)})
                              </span>
                            ) : (
                              <span className="text-gray-500">0</span>
                            )}
                          </td>
                          <td className="px-4 py-3 capitalize">{loan.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "financials" && financials && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border bg-white p-5 space-y-4">
                <h3 className="text-base font-semibold text-gray-900 border-b pb-2">
                  Profit & Loss Statement
                </h3>
                <div className="space-y-2 text-sm">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Income
                  </p>
                  {(financials.profitAndLoss?.income || []).map((row) => (
                    <div key={row.glAccountId} className="flex justify-between">
                      <span>
                        {row.accountCode} - {row.accountName}
                      </span>
                      <span className="font-medium">{formatINR(row.netBalance)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t pt-2 font-semibold">
                    <span>Total Income</span>
                    <span className="text-green-700">
                      {formatINR(financials.profitAndLoss?.totalIncome)}
                    </span>
                  </div>

                  <p className="text-xs font-semibold uppercase text-gray-500 pt-3">
                    Expenses
                  </p>
                  {(financials.profitAndLoss?.expenses || []).map((row) => (
                    <div key={row.glAccountId} className="flex justify-between">
                      <span>
                        {row.accountCode} - {row.accountName}
                      </span>
                      <span className="font-medium">{formatINR(row.netBalance)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t pt-2 font-semibold">
                    <span>Total Expenses</span>
                    <span className="text-red-700">
                      {formatINR(financials.profitAndLoss?.totalExpenses)}
                    </span>
                  </div>

                  <div className="flex justify-between border-t-2 pt-3 text-base font-bold">
                    <span>Net Profit / (Loss)</span>
                    <span
                      className={
                        (financials.profitAndLoss?.netProfitPaise || 0) >= 0
                          ? "text-green-700"
                          : "text-red-700"
                      }
                    >
                      {formatINR(financials.profitAndLoss?.netProfit)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border bg-white p-5 space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-base font-semibold text-gray-900">
                    Balance Sheet
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      financials.balanceSheet?.isBalanced
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {financials.balanceSheet?.isBalanced ? "Balanced" : "Out of Balance"}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Assets
                  </p>
                  {(financials.balanceSheet?.assets || []).map((row) => (
                    <div key={row.glAccountId} className="flex justify-between">
                      <span>
                        {row.accountCode} - {row.accountName}
                      </span>
                      <span className="font-medium">{formatINR(row.netBalance)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t pt-2 font-bold">
                    <span>Total Assets</span>
                    <span className="text-blue-900">
                      {formatINR(financials.balanceSheet?.totalAssets)}
                    </span>
                  </div>

                  <p className="text-xs font-semibold uppercase text-gray-500 pt-3">
                    Liabilities & Equity
                  </p>
                  {(financials.balanceSheet?.liabilities || []).map((row) => (
                    <div key={row.glAccountId} className="flex justify-between">
                      <span>
                        {row.accountCode} - {row.accountName}
                      </span>
                      <span className="font-medium">{formatINR(row.netBalance)}</span>
                    </div>
                  ))}
                  {(financials.balanceSheet?.equity || []).map((row) => (
                    <div key={row.glAccountId} className="flex justify-between">
                      <span>
                        {row.accountCode} - {row.accountName}
                      </span>
                      <span className="font-medium">{formatINR(row.netBalance)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between">
                    <span>Current Period Earnings (P&L)</span>
                    <span className="font-medium">
                      {formatINR(financials.balanceSheet?.currentPeriodEarnings)}
                    </span>
                  </div>

                  <div className="flex justify-between border-t-2 pt-3 text-base font-bold">
                    <span>Total Liabilities & Equity</span>
                    <span className="text-blue-900">
                      {formatINR(financials.balanceSheet?.liabilitiesAndEquityTotal)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "spread" && spreadReport && (
            <SpreadMarginReport
              data={spreadReport}
              canExport={canExport}
              exporting={exporting}
              onExportCsv={handleExportCsv}
            />
          )}
        </>
      )}
    </div>
  );
}
