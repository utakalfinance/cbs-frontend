import { useEffect, useState } from "react";
import { Link, useOutlet } from "react-router-dom";
import {
  Users,
  Wallet,
  ArrowLeftRight,
  ClipboardCheck,
  Banknote,
  ArrowUpFromLine,
  ClipboardList,
  Send,
  BookOpen,
  PiggyBank,
  HandCoins,
  UserCog,
  Building,
  FileText,
  ShieldCheck,
  Settings,
  ArrowRight,
  Plus,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import api from "../lib/api";
import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import usePermission from "../hooks/usePermission";
import { NAV_GROUPS, navigation } from "../config/navigation";

const ICONS = {
  users: Users,
  wallet: Wallet,
  transactions: ArrowLeftRight,
  approvals: ClipboardCheck,
  deposits: Banknote,
  withdrawals: ArrowUpFromLine,
  daily_collections: ClipboardList,
  transfers: Send,
  term_deposits: PiggyBank,
  loans: HandCoins,
  gl: BookOpen,
  employees: UserCog,
  branches: Building,
  reports: FileText,
  audit: ShieldCheck,
  settings: Settings,
};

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
  // {
  //   label: "Fund Transfer",
  //   path: "/dashboard/transfers",
  //   permission: "transfers.create",
  //   icon: Send,
  // },
];

const formatINR = (rupees = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(rupees) || 0);

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { can } = usePermission();
  const outlet = useOutlet();

  const canViewSummary = can("reports.view");
  const canApprove = can([
    "deposits.approve",
    "withdrawals.approve",
    "transfers.approve",
  ]);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (outlet || !canViewSummary) return;
    let cancelled = false;
    api
      .get("/reports/summary")
      .then(({ data }) => {
        if (!cancelled) setSummary(data.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [outlet, canViewSummary]);

  const moduleGroups = NAV_GROUPS.filter((g) => g !== "Home")
    .map((group) => ({
      group,
      items: navigation.filter(
        (item) => item.group === group && can(item.permission)
      ),
    }))
    .filter((section) => section.items.length > 0);

  const visibleQuickActions = QUICK_ACTIONS.filter((a) => can(a.permission));
  const pendingTotal = summary?.pendingQueue?.total ?? 0;
  const overdueLoans = summary?.loans?.overdue;

  const kpiCards = summary
    ? [
        {
          label: "Total Customers",
          value: summary.customers?.total ?? 0,
          subtext: `${summary.customers?.kycVerified ?? 0} KYC verified`,
          subtextClass: "text-emerald-700",
          icon: Users,
          iconClass: "bg-blue-50 text-blue-900",
          to: can("customers.view") ? "/dashboard/customers" : null,
        },
        {
          label: "Ledger Savings Holdings",
          value: formatINR(summary.ledger?.netCustomerHoldings?.rupees),
          subtext: `${summary.accounts?.active ?? 0} active accounts`,
          subtextClass: "text-slate-500",
          valueClass: "font-mono text-blue-900",
          icon: Wallet,
          iconClass: "bg-emerald-50 text-emerald-700",
          // to: can("accounts.view") ? "/dashboard/accounts" : null,
          to: null,
        },
        {
          label: "Loan Book Outstanding",
          value: formatINR(summary.loans?.outstandingPrincipal?.rupees),
          subtext: `${summary.loans?.activeDisbursedCount ?? 0} active disbursed`,
          subtextClass: "text-amber-700",
          valueClass: "font-mono text-gray-900",
          icon: HandCoins,
          iconClass: "bg-amber-50 text-amber-700",
          to: can("loans.view") ? "/dashboard/loans" : null,
        },
        {
          label: "Branches & Staff",
          value: `${summary.organization?.activeBranches ?? 0} / ${summary.organization?.activeStaff ?? 0}`,
          subtext: "Active branches • Active staff",
          subtextClass: "text-slate-500",
          icon: Building,
          iconClass: "bg-slate-100 text-slate-700",
          to: can("branches.view")
            ? "/dashboard/branches"
            : can("employees.view")
              ? "/dashboard/employees"
              : null,
        },
      ]
    : [];

  const pendingBreakdown = summary
    ? [
        {
          label: "Deposits",
          count: summary.pendingQueue?.deposits ?? 0,
          to: "/dashboard/pending-approvals",
        },
        {
          label: "Withdrawals",
          count: summary.pendingQueue?.withdrawals ?? 0,
          to: "/dashboard/pending-approvals",
        },
        {
          label: "Fund Transfers",
          count: summary.pendingQueue?.transfers ?? 0,
          to: "/dashboard/pending-approvals",
        },
        {
          label: "Loan Applications",
          count: summary.pendingQueue?.loanApplications ?? 0,
          to: "/dashboard/loans",
        },
        {
          label: "Reversals",
          count: summary.pendingQueue?.reversals ?? 0,
          to: "/dashboard/pending-approvals",
        },
      ]
    : [];

  return (
    <DashboardLayout user={user} onLogout={logout}>
      {outlet || (
        <div className="space-y-6">
          {/* Welcome & Quick Teller Actions Bar */}
          <section className="rounded-xl border border-slate-200/90 bg-white px-5 py-4 sm:px-6 sm:py-5 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Welcome back, {user?.name || "Team"}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Utkal Finance Core Banking Operations •{" "}
                  <span className="font-medium capitalize text-slate-700">
                    {user?.role?.replaceAll("_", " ") || "Staff"}
                  </span>
                  {user?.employeeId ? (
                    <span className="font-mono text-xs text-slate-500">
                      {" "}
                      ({user.employeeId})
                    </span>
                  ) : null}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canApprove && pendingTotal > 0 && (
                  <Link
                    to="/dashboard/pending-approvals"
                    className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-amber-800 hover:bg-amber-100 transition-colors"
                  >
                    <ClipboardCheck size={15} />
                    <span>{pendingTotal} Pending Approval(s)</span>
                    <ArrowRight size={14} />
                  </Link>
                )}

                {visibleQuickActions.map(
                  ({ label, path, icon: Icon, primary }) => (
                    <Link
                      key={path}
                      to={path}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors ${
                        primary
                          ? "bg-blue-900 text-white hover:bg-blue-800 shadow-2xs"
                          : "border border-slate-300 bg-white text-gray-700 hover:bg-slate-50"
                      }`}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </Link>
                  )
                )}
              </div>
            </div>
          </section>

          {/* Standalone 4-Card KPI Row */}
          {canViewSummary && summary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {kpiCards.map(
                ({
                  label,
                  value,
                  subtext,
                  subtextClass,
                  valueClass,
                  icon: Icon,
                  iconClass,
                  to,
                }) => {
                  const content = (
                    <>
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
                      <p
                        className={`mt-2.5 text-2xl font-bold tabular-nums ${
                          valueClass || "text-gray-900"
                        }`}
                      >
                        {value}
                      </p>
                      <p className={`mt-1 text-xs ${subtextClass}`}>{subtext}</p>
                    </>
                  );

                  return to ? (
                    <Link
                      key={label}
                      to={to}
                      className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-blue-900/40 hover:shadow-xs"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div
                      key={label}
                      className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs"
                    >
                      {content}
                    </div>
                  );
                }
              )}
            </div>
          )}

          {/* Operational Snapshot: Cashflow & Term Deposits + Checker Queue */}
          {canViewSummary && summary && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <section className="lg:col-span-7 rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900">
                      Cashflow &amp; Term Deposit Book
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cumulative settled volume and active deposit commitments
                    </p>
                  </div>
                  {/* {can("reports.view") && (
                    <Link
                      to="/dashboard/reports"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline"
                    >
                      Full Reports
                      <ArrowRight size={13} />
                    </Link>
                  )} */}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs text-slate-500">Deposits</p>
                    <p className="mt-1 font-mono text-base font-bold text-emerald-700 tabular-nums">
                      {formatINR(summary.cashflow?.deposits?.rupees)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {summary.cashflow?.deposits?.count ?? 0} transactions
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs text-slate-500">Withdrawals</p>
                    <p className="mt-1 font-mono text-base font-bold text-gray-900 tabular-nums">
                      {formatINR(summary.cashflow?.withdrawals?.rupees)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {summary.cashflow?.withdrawals?.count ?? 0} transactions
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs text-slate-500">Fund Transfers</p>
                    <p className="mt-1 font-mono text-base font-bold text-blue-900 tabular-nums">
                      {formatINR(summary.cashflow?.transfers?.rupees)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {summary.cashflow?.transfers?.count ?? 0} transactions
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Link
                    to="/dashboard/term-deposits"
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 hover:border-blue-900/40 hover:bg-slate-50/60 transition-colors"
                  >
                    <div>
                      <p className="text-xs text-slate-500">
                        Active Fixed Deposits ({summary.termDeposits?.activeFdCount ?? 0})
                      </p>
                      <p className="font-mono text-sm font-semibold text-gray-900 tabular-nums mt-0.5">
                        {formatINR(summary.termDeposits?.activeFdPrincipal?.rupees)}
                      </p>
                    </div>
                    <PiggyBank size={17} className="text-blue-900 shrink-0" />
                  </Link>

                  <Link
                    to="/dashboard/term-deposits"
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 hover:border-blue-900/40 hover:bg-slate-50/60 transition-colors"
                  >
                    <div>
                      <p className="text-xs text-slate-500">
                        Active Recurring Deposits ({summary.termDeposits?.activeRdCount ?? 0})
                      </p>
                      <p className="font-mono text-sm font-semibold text-gray-900 tabular-nums mt-0.5">
                        {formatINR(summary.termDeposits?.rdTotalCollected?.rupees)}
                      </p>
                    </div>
                    <PiggyBank size={17} className="text-emerald-700 shrink-0" />
                  </Link>
                </div>
              </section>

              <section className="lg:col-span-5 rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900">
                      Checker Queue &amp; Risk Alerts
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Items awaiting supervisory review
                    </p>
                  </div>
                  {canApprove && (
                    <Link
                      to="/dashboard/pending-approvals"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline"
                    >
                      Open Queue
                      <ArrowRight size={13} />
                    </Link>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {pendingBreakdown.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between py-2 text-xs sm:text-sm"
                    >
                      <span className="text-slate-600">{item.label}</span>
                      <span
                        className={`inline-flex min-w-7 items-center justify-center rounded-full px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                          item.count > 0
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>

                {(overdueLoans?.overdueInstallments ?? 0) > 0 ? (
                  <Link
                    to="/dashboard/loans"
                    className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 hover:bg-red-100/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={15} className="shrink-0" />
                      <span>
                        <strong>{overdueLoans.overdueInstallments}</strong> overdue EMI(s) across{" "}
                        {overdueLoans.affectedLoanCount} loan(s)
                      </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums shrink-0">
                      {formatINR(overdueLoans.overdueAmount?.rupees)}
                    </span>
                  </Link>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-800">
                    <CheckCircle2 size={15} className="shrink-0" />
                    <span>No overdue loan installments reported.</span>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Balanced Module Workspace Directory */}
          <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-flow-dense gap-4">
            {moduleGroups.map(({ group, items }) => {
              const spanFull = items.length >= 3;
              const innerGridClass =
                items.length >= 5
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
                  : items.length >= 3
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                    : "grid-cols-1";
              return (
                <section
                  key={group}
                  className={`rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs ${
                    spanFull ? "lg:col-span-3" : ""
                  }`}
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3.5">
                    {group}
                  </h3>
                  <div className={`grid gap-3 ${innerGridClass}`}>
                    {items.map(({ title, description, path, icon }) => {
                      const Icon = ICONS[icon] || Wallet;
                      return (
                        <Link
                          key={path}
                          to={path}
                          className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5 hover:border-blue-900/40 hover:bg-blue-50/30 transition-all"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900 group-hover:bg-blue-900 group-hover:text-white transition-colors">
                              <Icon size={17} />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-semibold text-sm text-gray-900">
                                {title}
                              </h4>
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                                {description}
                              </p>
                            </div>
                          </div>
                          <ArrowRight
                            size={15}
                            className="mt-1 shrink-0 text-slate-300 group-hover:text-blue-900 group-hover:translate-x-0.5 transition-all"
                          />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
