import { CalendarClock, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { CopyButton, StatusBadge } from "./PortalShared";
import {
  formatDate,
  formatINR,
  maskAccountNumber,
  pluralize,
} from "./portalUtils";

export default function PortalOverviewTab({
  overview,
  operativeAccounts,
  termDepositAccounts,
  revealedAccounts,
  onToggleAccountMask,
  recentActivity,
  upcomingDues,
  onSelectAccountStatement,
  onNavigateTab,
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Account Summary
          </h1>
          <p className="text-xs text-slate-500">
            Consolidated overview of your operative accounts, deposits, and
            loans.
          </p>
        </div>
      </div>

      {overview.customer?.kycStatus &&
        overview.customer.kycStatus !== "verified" && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="font-semibold">
                {overview.customer.kycStatus === "rejected"
                  ? "KYC Verification Rejected"
                  : "KYC Verification Pending"}
              </strong>
              <p className="text-xs text-amber-800 mt-0.5">
                {overview.customer.membershipStatus === "active"
                  ? `Your membership (${overview.customer.membershipId || "₹200 Paid"}) is active. `
                  : ""}
                Savings Accounts, FD, RD, and Loans will be enabled after branch
                staff verifies your KYC documents.
              </p>
            </div>
            <StatusBadge status={overview.customer.kycStatus} />
          </div>
        )}

      {/* Consolidated Relationship Strip (Single Source of Truth) */}
      <div className="rounded-lg border border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Operative Balance
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-blue-900">
            {formatINR(overview.summary?.totalBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pluralize(
              overview.summary?.operativeAccountCount ??
                operativeAccounts.length,
              "operative account"
            )}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Term Deposits (FD &amp; RD)
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {formatINR(
              overview.summary?.totalTermDeposit ??
                overview.summary?.totalFdPrincipal
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pluralize(overview.summary?.activeFdCount || 0, "FD")} •{" "}
            {pluralize(overview.summary?.activeRdCount || 0, "RD")}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Loan Outstanding
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {formatINR(overview.summary?.totalLoanOutstanding)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pluralize(overview.summary?.activeLoanCount || 0, "active loan")}
          </p>
        </div>
      </div>

      {/* Asymmetric 2-Column Banking Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Operative Accounts Table */}
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Operative Accounts
              </h2>
              <span className="text-xs text-slate-500">
                Savings &amp; Current
              </span>
            </div>

            {operativeAccounts.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">
                No savings or current accounts linked to your profile.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Account</th>
                      <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">
                        Withdrawable
                      </th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">
                        Available Balance
                      </th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">
                        Statement
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {operativeAccounts.map((acc) => {
                      const isRevealed = Boolean(revealedAccounts[acc._id]);
                      return (
                        <tr key={acc._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 whitespace-nowrap">
                              <span className="font-mono text-xs font-semibold text-slate-900">
                                {isRevealed
                                  ? acc.accountNumber
                                  : maskAccountNumber(acc.accountNumber)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onToggleAccountMask(acc._id)}
                                title={
                                  isRevealed
                                    ? "Mask number"
                                    : "Show full number"
                                }
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                {isRevealed ? (
                                  <EyeOff size={13} />
                                ) : (
                                  <Eye size={13} />
                                )}
                              </button>
                              <CopyButton
                                value={acc.accountNumber}
                                label="Copy account number"
                                compact
                              />
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 capitalize">
                              {acc.savingsProduct?.productName ||
                                acc.accountType?.replaceAll("_", " ")}
                              {acc.branch?.branchName
                                ? ` • ${acc.branch.branchName}`
                                : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge status={acc.status} />
                          </td>
                          <td className="px-4 py-3 text-right text-xs tabular-nums text-slate-600 whitespace-nowrap">
                            <div>
                              {formatINR(acc.withdrawableBalance ?? acc.balance)}
                            </div>
                            {Number(acc.minimumBalance || 0) > 0 && (
                              <div className="text-[10px] text-slate-400">
                                Min bal {formatINR(acc.minimumBalance)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatINR(acc.availableBalance ?? acc.balance)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onSelectAccountStatement(acc._id)}
                              className="text-xs font-medium text-blue-900 hover:underline"
                            >
                              View →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Term Deposit Accounts Table */}
          {termDepositAccounts.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Term Deposit Accounts
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigateTab("products")}
                  className="text-xs font-medium text-blue-900 hover:underline"
                >
                  FD &amp; RD Details →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Account</th>
                      <th className="px-4 py-2.5 whitespace-nowrap">Type</th>
                      <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">
                        Deposited Balance
                      </th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">
                        Statement
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {termDepositAccounts.map((acc) => {
                      const isRevealed = Boolean(revealedAccounts[acc._id]);
                      return (
                        <tr key={acc._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1 whitespace-nowrap">
                              <span className="font-mono text-xs font-semibold text-slate-900">
                                {isRevealed
                                  ? acc.accountNumber
                                  : maskAccountNumber(acc.accountNumber)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onToggleAccountMask(acc._id)}
                                title={
                                  isRevealed
                                    ? "Mask number"
                                    : "Show full number"
                                }
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                {isRevealed ? (
                                  <EyeOff size={13} />
                                ) : (
                                  <Eye size={13} />
                                )}
                              </button>
                              <CopyButton
                                value={acc.accountNumber}
                                label="Copy account number"
                                compact
                              />
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs capitalize text-slate-600 whitespace-nowrap">
                            {acc.accountType?.replaceAll("_", " ")}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <StatusBadge status={acc.status} />
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatINR(acc.balance)}
                          </td>
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onSelectAccountStatement(acc._id)}
                              className="text-xs font-medium text-blue-900 hover:underline"
                            >
                              View →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recent Transactions Table */}
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Transactions
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab("accounts")}
                className="text-xs font-medium text-blue-900 hover:underline"
              >
                Full Passbook →
              </button>
            </div>

            {recentActivity.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">
                No transactions posted on your accounts yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Particulars</th>
                      <th className="px-4 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentActivity.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(item.date)}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs sm:text-sm font-medium text-slate-900">
                              {item.title}
                            </p>
                            {item.status !== "posted" &&
                              item.status !== "approved" && (
                                <StatusBadge status={item.status} />
                              )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 font-mono">
                            A/C {maskAccountNumber(item.accountNumber)}
                            {item.reference && item.reference !== "-"
                              ? ` • Ref ${item.reference}`
                              : ""}
                          </p>
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right text-sm font-semibold tabular-nums whitespace-nowrap ${
                            item.isCredit
                              ? "text-emerald-700"
                              : "text-slate-900"
                          }`}
                        >
                          {item.isCredit ? "+" : "-"}
                          {formatINR(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Rail: Upcoming Dues & Maturities + Quick Services */}
        <div className="xl:col-span-4 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <CalendarClock size={15} className="text-blue-900" />
                Upcoming Dues &amp; Maturities
              </h2>
            </div>

            {upcomingDues.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">
                No upcoming EMIs, RD installments, or FD maturities.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingDues.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-900">
                          {item.kind}
                        </span>
                        {item.subtitle && (
                          <span className="text-[11px] font-medium text-slate-700">
                            • {item.subtitle}
                          </span>
                        )}
                        {item.overdue && <StatusBadge status="overdue" />}
                      </div>
                      <p className="mt-0.5 text-[11px] font-mono text-slate-500 truncate">
                        {item.refCode || item.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Due {formatDate(item.dueDate)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-slate-900 shrink-0">
                      {formatINR(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-blue-900" />
                Account Limits &amp; KYC
              </h2>
              <StatusBadge status={overview.customer?.kycStatus} />
            </div>
            {(() => {
              const primaryOp = operativeAccounts[0] || null;
              const product = primaryOp?.savingsProduct || null;
              return (
                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <dt className="text-slate-500">Savings Interest Rate</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      {product?.interestRate !== undefined &&
                      product?.interestRate !== null
                        ? `${product.interestRate}% p.a.`
                        : "-"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <dt className="text-slate-500">Minimum Balance</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      {primaryOp
                        ? formatINR(primaryOp.minimumBalance || 0)
                        : "-"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <dt className="text-slate-500">Daily Withdrawal Limit</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      {product?.dailyWithdrawalLimitPaise
                        ? formatINR(product.dailyWithdrawalLimitPaise / 100)
                        : "-"}
                    </dd>
                  </div>
                </dl>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
