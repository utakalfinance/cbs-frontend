import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  HandCoins,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import LoanApplicationForm from "../components/loans/LoanApplicationForm";
import LoanDetails from "../components/loans/LoanDetails";
import LoanModal from "../components/loans/LoanModal";
import { formatINR } from "../utils/formatters";
import { DOT_STATUS_STYLES as STATUS_STYLE } from "../utils/statusStyles";

const FREQUENCY_LABEL = {
  monthly: "Monthly",
  daily: "Daily",
  weekly: "Weekly",
  fortnightly: "15 Days",
};

const ASSET_STYLE = {
  standard: {
    label: "Standard",
    cls: "border-slate-200 bg-white text-slate-600",
  },
  sma_0: {
    label: "SMA-0",
    cls: "border-amber-200 bg-amber-50 text-amber-800",
  },
  sma_1: {
    label: "SMA-1",
    cls: "border-orange-200 bg-orange-50 text-orange-800",
  },
  sma_2: {
    label: "SMA-2",
    cls: "border-rose-200 bg-rose-50 text-rose-800",
  },
  npa: {
    label: "NPA",
    cls: "border-red-300 bg-red-100 text-red-800 font-semibold",
  },
};

export default function Loans() {
  const { can } = usePermission();
  const canApply = can("loans.apply");
  const canApprove = can("loans.approve");

  const [loans, setLoans] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [filters, setFilters] = useState({
    search: "",
    loanType: "",
    status: "",
    assetClassification: "",
  });

  const [loading, setLoading] = useState(true);
  const [runningEod, setRunningEod] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showApply, setShowApply] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState(null);

  const fetchLoans = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError("");
        const { data } = await api.get("/loans", {
          params: {
            page,
            limit: 10,
            search: filters.search,
            loanType: filters.loanType,
            status: filters.status,
            assetClassification: filters.assetClassification || undefined,
          },
        });
        setLoans(data.data || []);
        setSummary(data.summary || {});
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load loans");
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
        const { data } = await api.get("/loans", {
          params: {
            page: 1,
            limit: 10,
            search: filters.search,
            loanType: filters.loanType,
            status: filters.status,
            assetClassification: filters.assetClassification || undefined,
          },
        });
        if (!cancelled) {
          setError("");
          setLoans(data.data || []);
          setSummary(data.summary || {});
          setPagination(
            data.pagination || { page: 1, totalPages: 1, total: 0 }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load loans");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filters]);

  const handleRunLoanEod = async () => {
    try {
      setRunningEod(true);
      setError("");
      setMessage("");
      const { data } = await api.post("/loans/eod-run");
      setMessage(data.message || "Loan EOD job completed");
      await fetchLoans(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to run Loan EOD job");
    } finally {
      setRunningEod(false);
    }
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.loanType ||
      filters.status ||
      filters.assetClassification
  );

  const clearFilters = () => {
    setFilters({
      search: "",
      loanType: "",
      status: "",
      assetClassification: "",
    });
  };

  const summaryCards = [
    {
      key: "all",
      label: "Total Loans",
      value: summary.total ?? pagination.total ?? 0,
      hint: `${summary.approved ?? 0} approved awaiting disbursal`,
      icon: HandCoins,
      iconClass: "bg-blue-50 text-blue-900",
      active: !filters.status && !filters.loanType,
      onClick: () => setFilters((p) => ({ ...p, status: "", loanType: "" })),
    },
    {
      key: "applied",
      label: "Pending Review",
      value: summary.applied ?? 0,
      hint: "Awaiting credit approval",
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: filters.status === "applied",
      onClick: () =>
        setFilters((p) => ({
          ...p,
          status: p.status === "applied" ? "" : "applied",
        })),
    },
    {
      key: "disbursed",
      label: "Active Disbursed",
      value: summary.disbursed ?? 0,
      hint: `Outstanding: ${formatINR(summary.outstandingPrincipal ?? 0)}`,
      icon: CheckCircle2,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: filters.status === "disbursed",
      onClick: () =>
        setFilters((p) => ({
          ...p,
          status: p.status === "disbursed" ? "" : "disbursed",
        })),
    },
    {
      key: "overdue",
      label: "Overdue / NPA",
      value: summary.overdueLoans ?? 0,
      hint: `${summary.smaLoans ?? 0} SMA • ${summary.npaLoans ?? 0} NPA`,
      icon: AlertTriangle,
      iconClass: "bg-red-50 text-red-700",
      active: filters.assetClassification === "npa",
      onClick: () =>
        setFilters((p) => ({
          ...p,
          status: "disbursed",
          assetClassification:
            p.assetClassification === "npa" ? "" : "npa",
        })),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Loan Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Personal (Monthly), Group (Daily / Weekly / 15 Days), and Business (Daily / Weekly / 15 Days) loans with dynamic interest rates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canApprove && (
            <button
              type="button"
              onClick={handleRunLoanEod}
              disabled={runningEod}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50 transition-colors"
            >
              <Clock size={16} />
              {runningEod ? "Running EOD..." : "Run Loan EOD"}
            </button>
          )}

          {canApply && (
            <button
              onClick={() => setShowApply(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 shadow-2xs transition-colors"
            >
              <Plus size={18} />
              Apply for Loan
            </button>
          )}
        </div>
      </div>

      <>
          {message && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {message}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Operational KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {summaryCards.map(
              ({
                key,
                label,
                value,
                hint,
                icon: Icon,
                iconClass,
                active,
                onClick,
              }) => (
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
                  <p className="mt-1 text-xs text-slate-500 truncate">{hint}</p>
                </button>
              )
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="flex flex-wrap gap-3 border-b border-slate-200/80 bg-slate-50/40 p-4">
              <div className="relative flex-1 min-w-56">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, search: e.target.value }))
                  }
                  placeholder="Search loan number..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <select
                value={filters.loanType}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, loanType: e.target.value }))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All Loan Types</option>
                <option value="personal">Personal</option>
                <option value="group">Group</option>
                <option value="business">Business</option>
              </select>

              <select
                value={filters.status}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, status: e.target.value }))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All Statuses</option>
                <option value="applied">Applied</option>
                <option value="approved">Approved</option>
                <option value="disbursed">Disbursed</option>
                <option value="rejected">Rejected</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={filters.assetClassification}
                onChange={(e) =>
                  setFilters((p) => ({
                    ...p,
                    assetClassification: e.target.value,
                  }))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All Asset Classes</option>
                <option value="standard">Standard (0 DPD)</option>
                <option value="sma_0">SMA-0 (1–30 DPD)</option>
                <option value="sma_1">SMA-1 (31–60 DPD)</option>
                <option value="sma_2">SMA-2 (61–90 DPD)</option>
                <option value="npa">NPA (90+ DPD)</option>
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
                onClick={() => fetchLoans(pagination.page)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Loading loans...
              </div>
            ) : loans.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No loan applications match the current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Loan #</th>
                      <th className="px-4 py-3">Borrower</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3 text-right">Principal</th>
                      <th className="px-4 py-3 text-right">EMI</th>
                      <th className="px-4 py-3 text-right">Outstanding</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loans.map((l) => {
                      const statusStyle =
                        STATUS_STYLE[l.status] || STATUS_STYLE.closed;
                      return (
                        <tr
                          key={l._id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="px-4 py-3.5 align-top">
                            <button
                              type="button"
                              onClick={() => setSelectedLoan(l)}
                              className="font-mono text-xs font-semibold text-blue-900 hover:underline tabular-nums"
                            >
                              {l.loanNumber}
                            </button>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-medium text-gray-900">
                              {l.customer?.fullName || "-"}
                            </p>
                            {l.customer?.customerCode && (
                              <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                                {l.customer.customerCode}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top capitalize text-slate-700">
                            <p className="font-medium text-gray-900">
                              {l.loanType}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {FREQUENCY_LABEL[l.repaymentFrequency] ||
                                "Monthly"}{" "}
                              • {l.interestRate}% p.a.
                            </p>
                            {l.loanType === "group" &&
                              Array.isArray(l.groupMembers) &&
                              l.groupMembers.length > 0 && (
                                <p className="text-[11px] text-blue-800">
                                  {l.groupMembers.length} members
                                </p>
                              )}
                          </td>
                          <td className="px-4 py-3.5 align-top text-right font-mono font-medium text-gray-900 tabular-nums">
                            {formatINR(l.principalAmount)}
                          </td>
                          <td className="px-4 py-3.5 align-top text-right font-mono text-slate-700 tabular-nums">
                            {formatINR(l.emiAmount)}
                          </td>
                          <td className="px-4 py-3.5 align-top text-right font-mono font-semibold text-blue-900 tabular-nums">
                            {formatINR(l.outstandingPrincipal)}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <div className="flex flex-col items-start gap-1">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyle.pill}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                                />
                                {l.status}
                              </span>
                              <div className="flex flex-wrap items-center gap-1">
                                {l.status === "disbursed" &&
                                  l.assetClassification &&
                                  l.assetClassification !== "standard" && (
                                    <span
                                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-mono ${
                                        ASSET_STYLE[l.assetClassification]
                                          ?.cls || ASSET_STYLE.standard.cls
                                      }`}
                                    >
                                      {ASSET_STYLE[l.assetClassification]
                                        ?.label || l.assetClassification}{" "}
                                      • {l.dpd || 0}d
                                    </span>
                                  )}
                                {l.autoDebitEnabled && (
                                  <span className="inline-flex items-center rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-800">
                                    SI Auto
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-top text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedLoan(l)}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-blue-800 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                              title="Manage loan & EMIs"
                            >
                              <Eye size={15} />
                            </button>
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
                  {loans.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-slate-700 tabular-nums">
                  {pagination.total ?? 0}
                </span>{" "}
                loans • Page{" "}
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
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => fetchLoans(pagination.page - 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() => fetchLoans(pagination.page + 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>

      {showApply && (
        <LoanModal
          maxWidth="max-w-3xl"
          title="New Loan Application"
          subtitle="Select borrower, configure loan terms, and verify live FOIR eligibility."
          onClose={() => setShowApply(false)}
        >
          <LoanApplicationForm
            onCancel={() => setShowApply(false)}
            onSuccess={() => {
              setShowApply(false);
              fetchLoans(1);
            }}
          />
        </LoanModal>
      )}

      {selectedLoan && (
        <LoanModal
          maxWidth="max-w-4xl"
          title="Loan Management & EMIs"
          subtitle={`${selectedLoan.loanNumber}${selectedLoan.customer?.fullName ? ` • ${selectedLoan.customer.fullName}` : ""}`}
          onClose={() => setSelectedLoan(null)}
        >
          <LoanDetails
            loan={selectedLoan}
            onUpdated={(updated) => {
              setSelectedLoan(updated);
              fetchLoans(pagination.page);
            }}
            onClose={() => setSelectedLoan(null)}
          />
        </LoanModal>
      )}
    </div>
  );
}
