import { Banknote } from "lucide-react";
import api from "../../../lib/api";
import { EMI_STATUS_STYLE, formatDate, formatINR } from "./loanDetailsUtils";

export default function LoanScheduleAndReceipts({
  loanId,
  emiSchedule = [],
  repayments = [],
  canRepay,
  processing,
  paymentMode,
  onAction,
  onUpdated,
}) {
  return (
    <>
      {/* EMI Schedule Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="border-b border-slate-100 px-4 py-3">
          <h3 className="text-sm font-semibold text-gray-900">
            EMI Amortization Schedule
          </h3>
        </div>
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50/95 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Due Date</th>
                <th className="px-3 py-2.5 text-right">EMI</th>
                <th className="px-3 py-2.5 text-right">Principal</th>
                <th className="px-3 py-2.5 text-right">Interest</th>
                <th className="px-3 py-2.5 text-right">Penalty</th>
                <th className="px-3 py-2.5">Status</th>
                {canRepay && <th className="px-3 py-2.5 text-right">Pay</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {emiSchedule.map((inst) => {
                const instStyle =
                  EMI_STATUS_STYLE[inst.status] || EMI_STATUS_STYLE.pending;
                return (
                  <tr
                    key={inst.installmentNumber}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-700 tabular-nums">
                      #{inst.installmentNumber}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums">
                      {formatDate(inst.dueDate)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-gray-900 tabular-nums">
                      {formatINR(inst.emiPaise / 100)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {formatINR(inst.principalPaise / 100)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {formatINR(inst.interestPaise / 100)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-red-700 tabular-nums">
                      {formatINR((inst.penaltyPaise || 0) / 100)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${instStyle.pill}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${instStyle.dot}`}
                        />
                        {inst.status}
                      </span>
                    </td>
                    {canRepay && (
                      <td className="px-3 py-2.5 text-right">
                        {inst.status !== "paid" && (
                          <button
                            type="button"
                            disabled={processing}
                            onClick={() =>
                              onAction(async () => {
                                const { data } = await api.post(
                                  `/loans/${loanId}/repay`,
                                  {
                                    installmentNumber: inst.installmentNumber,
                                    paymentMode,
                                  }
                                );
                                onUpdated?.(data.data.loan);
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-900 px-2.5 py-1 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors"
                          >
                            <Banknote size={12} /> Pay
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Repayment Receipts Card */}
      {repayments.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Repayment Receipts
            </h3>
          </div>
          <div className="max-h-40 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2">Receipt #</th>
                  <th className="px-3 py-2">Type / EMI #</th>
                  <th className="px-3 py-2 text-right">Total Paid</th>
                  <th className="px-3 py-2 text-right">
                    Principal / Interest / Fee+Pen
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {repayments.map((r) => (
                  <tr key={r._id}>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {r.receiptNumber}
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {r.repaymentType === "foreclosure"
                        ? "Foreclosure"
                        : r.repaymentType === "part_prepayment"
                          ? "Part-Prepay"
                          : r.paymentMode === "auto_debit"
                            ? `#${r.installmentNumber} (SI)`
                            : `#${r.installmentNumber}`}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-gray-900 tabular-nums">
                      {formatINR(r.amount)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-600 tabular-nums">
                      {formatINR(r.principalPaidPaise / 100)} /{" "}
                      {formatINR(r.interestPaidPaise / 100)} /{" "}
                      {formatINR(
                        ((r.penaltyPaidPaise || 0) + (r.feePaidPaise || 0)) / 100
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
