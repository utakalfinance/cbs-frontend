import { useCallback, useEffect, useState } from "react";
import { Link, useOutlet } from "react-router-dom";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  ClipboardList,
  Plus,
  RefreshCw,
  ArrowUpFromLine,
} from "lucide-react";
import api from "../lib/api";
import DashboardLayout from "../components/layout/DashboardLayout";
import PageHeader from "../components/common/PageHeader";
import StatusBadge from "../components/common/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import { formatDateTime, formatINR } from "../utils/formatters";

const QUICK_ACTIONS = [
  {
    label: "Onboard Customer",
    path: "/dashboard/customers",
    permission: "customers.create",
    icon: Plus,
    primary: true,
  },
  {
    label: "New Deposit",
    path: "/dashboard/deposits",
    permission: "deposits.create",
    icon: Banknote,
  },
  {
    label: "New Withdrawal",
    path: "/dashboard/withdrawals",
    permission: "withdrawals.create",
    icon: ArrowUpFromLine,
  },
  {
    label: "Daily Collection",
    path: "/dashboard/daily-collections",
    permission: "daily_collections.submit",
    icon: ClipboardList,
  },
];

const getTodayIso = () => new Date().toISOString().slice(0, 10);

function PortfolioMixBars({ summary, todaySummary }) {
  const depositsCum = Number(summary?.cashflow?.deposits?.rupees || 0);
  const withdrawalsCum = Number(summary?.cashflow?.withdrawals?.rupees || 0);
  const cashflowMax = Math.max(depositsCum, withdrawalsCum, 1);

  const todayDep = Number(todaySummary?.cashflow?.deposits?.rupees || 0);
  const todayWd = Number(todaySummary?.cashflow?.withdrawals?.rupees || 0);
  const todayMax = Math.max(todayDep, todayWd, 1);

  const savingsHoldings = Math.max(
    0,
    Number(summary?.ledger?.netCustomerHoldings?.rupees || 0)
  );
  const fdBook = Number(summary?.termDeposits?.activeFdPrincipal?.rupees || 0);
  const rdBook = Number(summary?.termDeposits?.rdTotalCollected?.rupees || 0);
  const loanBook = Number(summary?.loans?.outstandingPrincipal?.rupees || 0);
  const bookTotal = Math.max(savingsHoldings + fdBook + rdBook + loanBook, 1);

  const mixSegments = [
    { label: "Savings", value: savingsHoldings, color: "#1E3A8A" },
    { label: "Fixed Deposits", value: fdBook, color: "#047857" },
    { label: "RD Collected", value: rdBook, color: "#0284C7" },
    { label: "Loan Book", value: loanBook, color: "#B45309" },
  ];

  return (
    <div className="space-y-4">
      {/* Daily vs Cumulative Cashflow Comparison SVG Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-md border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-2">
            <span>Today&apos;s Cashflow</span>
            <span className="font-mono text-slate-500">
              {todaySummary?.cashflow?.deposits?.count ?? 0} in /{" "}
              {todaySummary?.cashflow?.withdrawals?.count ?? 0} out
            </span>
          </div>
          <svg
            viewBox="0 0 240 44"
            className="w-full h-11 overflow-visible"
            role="img"
            aria-label="Today's deposits versus withdrawals bar comparison"
          >
            <text x="0" y="12" fontSize="10" fill="#475569">
              Deposits
            </text>
            <rect x="64" y="3" width="176" height="10" rx="2" fill="#E2E8F0" />
            <rect
              x="64"
              y="3"
              width={Math.max(todayDep > 0 ? 4 : 0, (todayDep / todayMax) * 176)}
              height="10"
              rx="2"
              fill="#047857"
            />
            <text x="0" y="34" fontSize="10" fill="#475569">
              Withdrawals
            </text>
            <rect x="64" y="25" width="176" height="10" rx="2" fill="#E2E8F0" />
            <rect
              x="64"
              y="25"
              width={Math.max(todayWd > 0 ? 4 : 0, (todayWd / todayMax) * 176)}
              height="10"
              rx="2"
              fill="#475569"
            />
          </svg>
          <div className="mt-1.5 flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-emerald-700 font-semibold">
              +{formatINR(todayDep)}
            </span>
            <span className="text-slate-700 font-semibold">
              -{formatINR(todayWd)}
            </span>
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-2">
            <span>Cumulative Settled Volume</span>
            <span className="font-mono text-slate-500">
              {summary?.cashflow?.deposits?.count ?? 0} in /{" "}
              {summary?.cashflow?.withdrawals?.count ?? 0} out
            </span>
          </div>
          <svg
            viewBox="0 0 240 44"
            className="w-full h-11 overflow-visible"
            role="img"
            aria-label="Cumulative deposits versus withdrawals bar comparison"
          >
            <text x="0" y="12" fontSize="10" fill="#475569">
              Deposits
            </text>
            <rect x="64" y="3" width="176" height="10" rx="2" fill="#E2E8F0" />
            <rect
              x="64"
              y="3"
              width={Math.max(
                depositsCum > 0 ? 4 : 0,
                (depositsCum / cashflowMax) * 176
              )}
              height="10"
              rx="2"
              fill="#1E3A8A"
            />
            <text x="0" y="34" fontSize="10" fill="#475569">
              Withdrawals
            </text>
            <rect x="64" y="25" width="176" height="10" rx="2" fill="#E2E8F0" />
            <rect
              x="64"
              y="25"
              width={Math.max(
                withdrawalsCum > 0 ? 4 : 0,
                (withdrawalsCum / cashflowMax) * 176
              )}
              height="10"
              rx="2"
              fill="#64748B"
            />
          </svg>
          <div className="mt-1.5 flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-blue-900 font-semibold">
              {formatINR(depositsCum)}
            </span>
            <span className="text-slate-700 font-semibold">
              {formatINR(withdrawalsCum)}
            </span>
          </div>
        </div>
      </div>

      {/* Balance Sheet Book Composition Bar */}
      <div>
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-slate-700">
            Active Book Composition
          </span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            Total Exposure: {formatINR(savingsHoldings + fdBook + rdBook + loanBook)}
          </span>
        </div>
        <div className="flex h-2.5 w-full overflow-hidden rounded bg-slate-200">
          {mixSegments.map((seg) => {
            const pct = (seg.value / bookTotal) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={seg.label}
                style={{ width: `${pct}%`, backgroundColor: seg.color }}
                title={`${seg.label}: ${formatINR(seg.value)}`}
              />
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
          {mixSegments.map((seg) => (
            <span key={seg.label} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-xs"
                style={{ backgroundColor: seg.color }}
              />
              <span>{seg.label}:</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {formatINR(seg.value)}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { can } = usePermission();
  const outlet = useOutlet();

  const canViewSummary = can("reports.view");
  const canViewTx = can("transactions.view");
  const canViewBranches = can("branches.view");
  const canViewCollections = can("daily_collections.view");
  const canApprove = can([
    "deposits.approve",
    "withdrawals.approve",
    "transfers.approve",
  ]);

  const [summary, setSummary] = useState(null);
  const [todaySummary, setTodaySummary] = useState(null);
  const [recentTx, setRecentTx] = useState([]);
  const [branches, setBranches] = useState([]);
  const [pendingCollectionsCount, setPendingCollectionsCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const today = getTodayIso();

    try {
      const tasks = [];

      if (canViewSummary) {
        tasks.push(
          api
            .get("/reports/summary")
            .then(({ data }) => setSummary(data.data || null))
            .catch(() => {})
        );
        tasks.push(
          api
            .get("/reports/summary", {
              params: { fromDate: today, toDate: today },
            })
            .then(({ data }) => setTodaySummary(data.data || null))
            .catch(() => {})
        );
      }

      if (canViewTx) {
        tasks.push(
          api
            .get("/transactions", { params: { page: 1, limit: 8 } })
            .then(({ data }) => setRecentTx(data.data || []))
            .catch(() => {})
        );
      }

      if (canViewBranches) {
        tasks.push(
          api
            .get("/branches", { params: { status: "active", page: 1, limit: 8 } })
            .then(({ data }) => setBranches(data.data || []))
            .catch(() => {})
        );
      }

      if (canViewCollections) {
        tasks.push(
          api
            .get("/daily-collections/batches", {
              params: { status: "pending_approval", page: 1, limit: 1 },
            })
            .then(({ data }) =>
              setPendingCollectionsCount(data.pagination?.total ?? 0)
            )
            .catch(() => {})
        );
      }

      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  }, [canViewSummary, canViewTx, canViewBranches, canViewCollections]);

  useEffect(() => {
    if (outlet) return;
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (!cancelled) await loadDashboard();
    })();
    return () => {
      cancelled = true;
    };
  }, [outlet, loadDashboard]);

  if (outlet) {
    return (
      <DashboardLayout user={user} onLogout={logout}>
        {outlet}
      </DashboardLayout>
    );
  }

  const visibleQuickActions = QUICK_ACTIONS.filter((a) => can(a.permission));
  const pendingQueue = summary?.pendingQueue || {};
  const pendingCheckerTotal =
    (pendingQueue.deposits ?? 0) +
    (pendingQueue.withdrawals ?? 0) +
    (pendingQueue.reversals ?? 0);
  const overdueLoans = summary?.loans?.overdue;

  const queueItems = summary
    ? [
        {
          label: "Pending Deposits",
          count: pendingQueue.deposits ?? 0,
          to: "/dashboard/pending-approvals",
          visible: can("deposits.view"),
        },
        {
          label: "Pending Withdrawals",
          count: pendingQueue.withdrawals ?? 0,
          to: "/dashboard/pending-approvals",
          visible: can("withdrawals.view"),
        },
        {
          label: "Pending Daily Collections",
          count: pendingCollectionsCount,
          to: "/dashboard/daily-collections",
          visible: canViewCollections,
        },
        {
          label: "Pending Reversals",
          count: pendingQueue.reversals ?? 0,
          to: "/dashboard/pending-approvals",
          visible: canApprove,
        },
        {
          label: "Pending Loan Applications",
          count: pendingQueue.loanApplications ?? 0,
          to: "/dashboard/loans",
          visible: can("loans.view"),
        },
        {
          label: "Customers Awaiting KYC",
          count: summary.customers?.kycPending ?? 0,
          to: "/dashboard/customers",
          visible: can("customers.view"),
        },
      ].filter((item) => item.visible)
    : [];

  return (
    <DashboardLayout user={user} onLogout={logout}>
      <div className="space-y-4">
        <PageHeader
          title="Operations Dashboard"
          subtitle={`Signed in as ${user?.name || "Staff"} (${
            user?.role?.replaceAll("_", " ") || "Staff"
          }${user?.employeeId ? ` • ${user.employeeId}` : ""})`}
          actions={
            <>
              <button
                type="button"
                onClick={loadDashboard}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
              {visibleQuickActions.map(
                ({ label, path, icon: Icon, primary }) => (
                  <Link
                    key={path}
                    to={path}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      primary
                        ? "bg-blue-900 text-white hover:bg-blue-800"
                        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </Link>
                )
              )}
            </>
          }
        />

        {/* Compact 5-Column Banking KPI Strip */}
        {canViewSummary && summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Link
              to={can("customers.view") ? "/dashboard/customers" : "/dashboard"}
              className="rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition-colors"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Customers &amp; KYC
              </p>
              <p className="mt-1.5 font-mono text-[22px] font-semibold text-slate-900 tabular-nums">
                {summary.customers?.total ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                <span className="text-emerald-700 font-medium">
                  {summary.customers?.kycVerified ?? 0} verified
                </span>
                {" • "}
                <span
                  className={
                    (summary.customers?.kycPending ?? 0) > 0
                      ? "text-amber-700 font-medium"
                      : ""
                  }
                >
                  {summary.customers?.kycPending ?? 0} pending
                </span>
              </p>
            </Link>

            <Link
              to={can("accounts.view") ? "/dashboard/accounts" : "/dashboard"}
              className="rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition-colors"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Active Accounts
              </p>
              <p className="mt-1.5 font-mono text-[22px] font-semibold text-blue-900 tabular-nums">
                {formatINR(summary.ledger?.netCustomerHoldings?.rupees)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {summary.accounts?.active ?? 0} active of{" "}
                {summary.accounts?.total ?? 0} total
              </p>
            </Link>

            <Link
              to={can("deposits.view") ? "/dashboard/deposits" : "/dashboard"}
              className="rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition-colors"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Today&apos;s Deposits / Payouts
              </p>
              <p className="mt-1.5 font-mono text-base font-semibold text-emerald-700 tabular-nums flex items-center gap-1">
                <ArrowDownLeft size={14} />
                {formatINR(todaySummary?.cashflow?.deposits?.rupees)}
              </p>
              <p className="mt-0.5 font-mono text-xs font-medium text-slate-700 tabular-nums flex items-center gap-1">
                <ArrowUpRight size={13} />
                {formatINR(todaySummary?.cashflow?.withdrawals?.rupees)} out
              </p>
            </Link>

            <Link
              to={can("loans.view") ? "/dashboard/loans" : "/dashboard"}
              className="rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition-colors"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Loan Book Outstanding
              </p>
              <p className="mt-1.5 font-mono text-[22px] font-semibold text-slate-900 tabular-nums">
                {formatINR(summary.loans?.outstandingPrincipal?.rupees)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {summary.loans?.activeDisbursedCount ?? 0} disbursed •{" "}
                <span
                  className={
                    (overdueLoans?.overdueInstallments ?? 0) > 0
                      ? "text-red-700 font-medium"
                      : ""
                  }
                >
                  {overdueLoans?.overdueInstallments ?? 0} overdue EMI
                </span>
              </p>
            </Link>

            <Link
              to={
                canApprove
                  ? "/dashboard/pending-approvals"
                  : "/dashboard/daily-collections"
              }
              className="rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-900/40 transition-colors"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Action Queue
              </p>
              <p
                className={`mt-1.5 font-mono text-[22px] font-semibold tabular-nums ${
                  pendingCheckerTotal + pendingCollectionsCount > 0
                    ? "text-amber-700"
                    : "text-slate-900"
                }`}
              >
                {pendingCheckerTotal + pendingCollectionsCount}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {pendingCheckerTotal} teller • {pendingCollectionsCount} batches
              </p>
            </Link>
          </div>
        )}

        {/* Middle Row: Cashflow & Portfolio Mix + Checker Queue & Alerts */}
        {canViewSummary && summary && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Cashflow &amp; Deposit Book Summary
                  </h2>
                  <p className="text-xs text-slate-500">
                    Daily counter movement, cumulative volume, and term deposit commitments
                  </p>
                </div>
                <Link
                  to="/dashboard/term-deposits"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline shrink-0"
                >
                  FD &amp; RD Book
                  <ArrowRight size={13} />
                </Link>
              </div>

              <PortfolioMixBars summary={summary} todaySummary={todaySummary} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                  <span className="text-xs text-slate-600">
                    Active Fixed Deposits ({summary.termDeposits?.activeFdCount ?? 0})
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatINR(summary.termDeposits?.activeFdPrincipal?.rupees)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                  <span className="text-xs text-slate-600">
                    Active Recurring Deposits ({summary.termDeposits?.activeRdCount ?? 0})
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatINR(summary.termDeposits?.rdTotalCollected?.rupees)}
                  </span>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Pending Approvals &amp; Risk Alerts
                    </h2>
                    <p className="text-xs text-slate-500">
                      Maker-checker queues and KYC/credit exceptions
                    </p>
                  </div>
                  {canApprove && (
                    <Link
                      to="/dashboard/pending-approvals"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline shrink-0"
                    >
                      Open Queue
                      <ArrowRight size={13} />
                    </Link>
                  )}
                </div>

                <div className="mt-2 divide-y divide-slate-100">
                  {queueItems.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="flex items-center justify-between py-2.5 text-xs hover:bg-slate-50 px-1.5 -mx-1.5 rounded transition-colors"
                    >
                      <span className="font-medium text-slate-700">
                        {item.label}
                      </span>
                      <span
                        className={`inline-flex min-w-7 items-center justify-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                          item.count > 0
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-slate-200 bg-slate-50 text-slate-500"
                        }`}
                      >
                        {item.count}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {(overdueLoans?.overdueInstallments ?? 0) > 0 ? (
                <Link
                  to="/dashboard/loans"
                  className="flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 hover:bg-red-100/70 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>
                      <strong>{overdueLoans.overdueInstallments}</strong> overdue
                      EMI(s) across {overdueLoans.affectedLoanCount} loan(s)
                    </span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums shrink-0">
                    {formatINR(overdueLoans.overdueAmount?.rupees)}
                  </span>
                </Link>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                  <CheckCircle2 size={15} className="shrink-0" />
                  <span>No overdue loan installments reported.</span>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Bottom Row: Recent Transactions & Branch Network */}
        {(canViewTx || canViewBranches) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {canViewTx && (
              <section
                className={`${
                  canViewBranches ? "lg:col-span-7" : "lg:col-span-12"
                } overflow-hidden rounded-lg border border-slate-200 bg-white`}
              >
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Recent Ledger Transactions
                    </h2>
                    <p className="text-xs text-slate-500">
                      Latest posted and clearing entries across branches
                    </p>
                  </div>
                  <Link
                    to="/dashboard/transactions"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline"
                  >
                    View All
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {recentTx.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No recent transactions recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Reference</th>
                          <th className="px-4 py-2.5">Type / Channel</th>
                          <th className="px-4 py-2.5">Date</th>
                          <th className="px-4 py-2.5 text-right">Amount</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {recentTx.map((tx) => (
                          <tr
                            key={tx._id}
                            className="hover:bg-slate-50/80 transition-colors"
                          >
                            <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                              {tx.referenceNumber || "-"}
                            </td>
                            <td className="px-4 py-2.5 capitalize text-slate-700">
                              {(tx.category || tx.transactionType || "-").replaceAll(
                                "_",
                                " "
                              )}
                              {tx.channel ? (
                                <span className="ml-1.5 text-[11px] uppercase text-slate-400">
                                  ({tx.channel})
                                </span>
                              ) : null}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                              {formatDateTime(tx.createdAt)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                              {formatINR(tx.amount ?? 0)}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={tx.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {canViewBranches && (
              <section
                className={`${
                  canViewTx ? "lg:col-span-5" : "lg:col-span-12"
                } overflow-hidden rounded-lg border border-slate-200 bg-white`}
              >
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Branch Network
                    </h2>
                    <p className="text-xs text-slate-500">
                      {summary?.organization?.activeBranches ?? branches.length}{" "}
                      active branches •{" "}
                      {summary?.organization?.activeStaff ?? 0} active staff
                    </p>
                  </div>
                  <Link
                    to="/dashboard/branches"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline"
                  >
                    Manage
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {branches.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No active branches configured.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Branch</th>
                          <th className="px-4 py-2.5">IFSC</th>
                          <th className="px-4 py-2.5 text-right">Staff</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {branches.map((b) => (
                          <tr
                            key={b._id}
                            className="hover:bg-slate-50/80 transition-colors"
                          >
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-semibold text-blue-900">
                                  {b.branchCode}
                                </span>
                                {b.isHeadOffice && (
                                  <span className="rounded border border-blue-200 bg-blue-50 px-1 py-0.5 text-[10px] font-semibold text-blue-800">
                                    HO
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate max-w-44">
                                {b.branchName}
                              </p>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700">
                              {b.ifscCode}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                              {b.activeStaffCount ?? 0}/{b.staffCount ?? 0}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={b.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
