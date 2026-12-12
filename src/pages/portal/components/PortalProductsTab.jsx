import { useState } from "react";
import { StatusBadge } from "./PortalShared";
import { formatDate, formatINR } from "./portalUtils";

export default function PortalProductsTab({ termDeposits, loans }) {
  const [expandedRdId, setExpandedRdId] = useState(null);
  const [expandedLoanId, setExpandedLoanId] = useState(null);
  const [showRejectedLoans, setShowRejectedLoans] = useState(true);

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Fixed Deposits ({termDeposits.fixedDeposits?.length || 0})
          </h2>
        </div>
        {(termDeposits.fixedDeposits || []).length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            No fixed deposits linked to your profile.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">FD Number</th>
                  <th className="px-4 py-2.5 text-right">Principal</th>
                  <th className="px-4 py-2.5">Rate / Tenure</th>
                  <th className="px-4 py-2.5 text-right">Maturity Value</th>
                  <th className="px-4 py-2.5">Maturity Date</th>
                  <th className="px-4 py-2.5">Auto-Renew</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {termDeposits.fixedDeposits.map((fd) => {
                  const principal = (fd.principalPaise || 0) / 100;
                  const maturity = (fd.maturityAmountPaise || 0) / 100;
                  const interest = Math.max(0, maturity - principal);
                  return (
                    <tr key={fd._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-900">
                        {fd.fdNumber}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {formatINR(principal)}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        {fd.interestRate}% p.a. • {fd.tenureMonths}m
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        <p className="font-semibold text-slate-900">
                          {formatINR(maturity)}
                        </p>
                        {interest > 0 && (
                          <p className="text-[11px] text-emerald-700">
                            +{formatINR(interest)} interest
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        {formatDate(fd.maturityDate)}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        {fd.autoRenew ? "Yes" : "No"}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={fd.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5">
          Recurring Deposits ({termDeposits.recurringDeposits?.length || 0})
        </h2>
        {(termDeposits.recurringDeposits || []).length === 0 ? (
          <p className="text-sm text-slate-500 py-2">
            No recurring deposits linked to your profile.
          </p>
        ) : (
          <div className="space-y-3">
            {termDeposits.recurringDeposits.map((rd) => {
              const installments = rd.installments || [];
              const paidInstallments = installments.filter(
                (i) => i.status === "paid"
              );
              const paidCount = paidInstallments.length;
              const depositedSoFar =
                paidInstallments.reduce(
                  (sum, i) => sum + (i.amountPaise || 0),
                  0
                ) / 100;
              const missedCount = installments.filter(
                (i) => i.status === "missed"
              ).length;
              const totalCount = rd.tenureMonths || installments.length || 1;
              const pct = Math.min(
                100,
                Math.round((paidCount / totalCount) * 100)
              );
              return (
                <div
                  key={rd._id}
                  className="rounded-lg border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-mono text-sm font-semibold text-[#0F2942]">
                          {rd.rdNumber}
                        </p>
                        <StatusBadge status={rd.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {rd.interestRate}% p.a. • {rd.tenureMonths}m • Matures{" "}
                        {formatDate(rd.maturityDate)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-sm">
                      <div>
                        <p className="text-[11px] text-slate-500">Monthly</p>
                        <p className="font-semibold tabular-nums">
                          {formatINR((rd.monthlyInstallmentPaise || 0) / 100)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Deposited</p>
                        <p className="font-semibold tabular-nums text-slate-900">
                          {formatINR(depositedSoFar)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Maturity</p>
                        <p className="font-bold tabular-nums">
                          {formatINR((rd.maturityAmountPaise || 0) / 100)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRdId((p) => (p === rd._id ? null : rd._id))
                        }
                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-slate-50"
                      >
                        {expandedRdId === rd._id
                          ? "Hide Installments"
                          : "Installment Schedule"}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>
                        Progress: <strong>{paidCount}</strong> / {totalCount}{" "}
                        paid ({pct}%)
                      </span>
                      {missedCount > 0 && (
                        <span className="font-medium text-rose-600">
                          {missedCount} missed
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#0F2942] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {expandedRdId === rd._id && installments.length > 0 && (
                    <div className="mt-2 border-t border-slate-200 pt-3 max-h-56 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 uppercase">
                          <tr>
                            <th className="px-3 py-2">#</th>
                            <th className="px-3 py-2">Due Date</th>
                            <th className="px-3 py-2 text-right">Amount</th>
                            <th className="px-3 py-2">Status</th>
                            <th className="px-3 py-2">Paid On</th>
                            <th className="px-3 py-2">Receipt</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {installments.map((inst) => (
                            <tr key={inst.installmentNumber}>
                              <td className="px-3 py-1.5 font-medium">
                                #{inst.installmentNumber}
                              </td>
                              <td className="px-3 py-1.5">
                                {formatDate(inst.dueDate)}
                              </td>
                              <td className="px-3 py-1.5 text-right tabular-nums">
                                {formatINR((inst.amountPaise || 0) / 100)}
                              </td>
                              <td className="px-3 py-1.5">
                                <StatusBadge status={inst.status} />
                              </td>
                              <td className="px-3 py-1.5 text-slate-500">
                                {inst.paidAt ? formatDate(inst.paidAt) : "-"}
                              </td>
                              <td className="px-3 py-1.5 font-mono">
                                {inst.receiptNumber || "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Loans &amp; EMI Schedules ({loans.length})
          </h2>
          {loans.some((l) => l.status === "rejected") && (
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showRejectedLoans}
                onChange={(e) => setShowRejectedLoans(e.target.checked)}
                className="rounded border-slate-300"
              />
              Show rejected applications
            </label>
          )}
        </div>
        {loans.length === 0 ? (
          <p className="text-sm text-slate-500 py-2">
            No loans linked to your profile.
          </p>
        ) : (
          <div className="space-y-3">
            {loans
              .filter((loan) => showRejectedLoans || loan.status !== "rejected")
              .map((loan) => {
                const isDisbursed = loan.status === "disbursed";
                const isClosed = loan.status === "closed";
                const isRejected = loan.status === "rejected";
                const canShowSchedule =
                  (isDisbursed || isClosed) &&
                  Array.isArray(loan.emiSchedule) &&
                  loan.emiSchedule.length > 0;
                const amountLabel =
                  isDisbursed || isClosed ? "Outstanding" : "Applied Amount";
                const amountValue = isDisbursed
                  ? (loan.outstandingPrincipalPaise || 0) / 100
                  : isClosed
                    ? 0
                    : (loan.principalPaise || 0) / 100;

                return (
                  <div
                    key={loan._id}
                    className={`rounded-lg border p-4 ${
                      isRejected
                        ? "border-slate-200 bg-slate-50/60"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-mono text-sm font-semibold text-[#0F2942]">
                            {loan.loanNumber}
                          </p>
                          <StatusBadge status={loan.status} />
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="capitalize">
                            {loan.loanProduct?.productName ||
                              `${loan.loanType} Loan`}
                          </span>{" "}
                          •{" "}
                          {loan.repaymentFrequency === "fortnightly"
                            ? "15 Days"
                            : loan.repaymentFrequency || "Monthly"}{" "}
                          • {loan.interestRate}% p.a. •{" "}
                          {loan.installmentsCount || loan.tenureMonths}{" "}
                          {loan.repaymentFrequency === "daily"
                            ? "days"
                            : loan.repaymentFrequency === "weekly"
                              ? "wks"
                              : loan.repaymentFrequency === "fortnightly"
                                ? "inst."
                                : "m"}
                        </p>
                        {isRejected && loan.rejectionReason && (
                          <p className="mt-1 text-xs text-rose-700">
                            Reason: {loan.rejectionReason}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-5 text-sm">
                        <div>
                          <p className="text-[11px] text-slate-500">
                            {amountLabel}
                          </p>
                          <p
                            className={`font-bold tabular-nums ${
                              isRejected
                                ? "text-slate-500 font-medium"
                                : "text-slate-900"
                            }`}
                          >
                            {formatINR(amountValue)}
                          </p>
                        </div>
                        {!isRejected && (
                          <div>
                            <p className="text-[11px] text-slate-500">
                              {isDisbursed ? "EMI" : "Est. EMI"}
                            </p>
                            <p className="font-medium tabular-nums">
                              {formatINR((loan.emiPaise || 0) / 100)}
                            </p>
                          </div>
                        )}
                        {canShowSchedule && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLoanId((p) =>
                                p === loan._id ? null : loan._id
                              )
                            }
                            className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-slate-50"
                          >
                            {expandedLoanId === loan._id
                              ? "Hide Schedule"
                              : "EMI Schedule"}
                          </button>
                        )}
                      </div>
                    </div>

                    {canShowSchedule && expandedLoanId === loan._id && (
                      <div className="mt-3 border-t border-slate-200 pt-3 max-h-56 overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 uppercase">
                            <tr>
                              <th className="px-3 py-2">#</th>
                              <th className="px-3 py-2">Due Date</th>
                              <th className="px-3 py-2 text-right">EMI</th>
                              <th className="px-3 py-2 text-right">Paid</th>
                              <th className="px-3 py-2">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {loan.emiSchedule.map((inst) => (
                              <tr key={inst.installmentNumber}>
                                <td className="px-3 py-1.5">
                                  #{inst.installmentNumber}
                                </td>
                                <td className="px-3 py-1.5">
                                  {formatDate(inst.dueDate)}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums">
                                  {formatINR((inst.emiPaise || 0) / 100)}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums">
                                  {formatINR((inst.paidAmountPaise || 0) / 100)}
                                </td>
                                <td className="px-3 py-1.5">
                                  <StatusBadge status={inst.status} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
