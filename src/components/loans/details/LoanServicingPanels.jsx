import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Landmark,
  Scissors,
  Send,
  X,
  XCircle,
} from "lucide-react";
import api from "../../../lib/api";
import { formatINR } from "./loanDetailsUtils";

export default function LoanServicingPanels({
  loan,
  canApprove,
  canDisburse,
  canMarkOverdue,
  canRepay,
  processing,
  paymentMode,
  onPaymentModeChange,
  onAction,
  onUpdated,
  onError,
}) {
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [prepayOpen, setPrepayOpen] = useState(false);
  const [prepayAmount, setPrepayAmount] = useState("");
  const [prepayMode, setPrepayMode] = useState("reduce_tenure");
  const [forecloseOpen, setForecloseOpen] = useState(false);
  const [foreclosureQuote, setForeclosureQuote] = useState(null);
  const [waiveForeclosureFee, setWaiveForeclosureFee] = useState(false);
  const [loadingQuote, setLoadingQuote] = useState(false);

  const loadForeclosureQuote = async (waive = false) => {
    try {
      setLoadingQuote(true);
      onError?.("");
      const { data } = await api.get(`/loans/${loan._id}/foreclosure-quote`, {
        params: { waiveFee: waive ? "true" : "false" },
      });
      setForeclosureQuote(data.data);
    } catch (err) {
      onError?.(
        err.response?.data?.message || "Unable to fetch foreclosure quote."
      );
    } finally {
      setLoadingQuote(false);
    }
  };

  const handleToggleForeclose = async () => {
    if (forecloseOpen) {
      setForecloseOpen(false);
      return;
    }
    setPrepayOpen(false);
    setForecloseOpen(true);
    setWaiveForeclosureFee(false);
    await loadForeclosureQuote(false);
  };

  const handlePartPrepay = async (e) => {
    e.preventDefault();
    await onAction(async () => {
      const { data } = await api.post(`/loans/${loan._id}/part-prepay`, {
        amount: prepayAmount,
        paymentMode,
        mode: prepayMode,
      });
      setPrepayAmount("");
      setPrepayOpen(false);
      onUpdated?.(data.data.loan);
    });
  };

  const handleConfirmForeclosure = async () => {
    await onAction(async () => {
      const { data } = await api.post(`/loans/${loan._id}/foreclose`, {
        paymentMode,
        waiveFee: waiveForeclosureFee,
      });
      setForecloseOpen(false);
      setForeclosureQuote(null);
      onUpdated?.(data.data.loan);
    });
  };

  return (
    <>
      {rejectMode && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAction(async () => {
              const { data } = await api.patch(`/loans/${loan._id}/reject`, {
                rejectionReason,
              });
              setRejectMode(false);
              onUpdated?.(data.data);
            });
          }}
          className="rounded-xl border border-red-200 bg-white p-4 space-y-3 shadow-2xs"
        >
          <label className="block text-xs font-medium text-red-900">
            Loan Rejection Reason *
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
            rows={2}
            placeholder="Enter loan rejection reason..."
            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectMode(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700"
            >
              Confirm Reject
            </button>
          </div>
        </form>
      )}

      {/* Action Controls Bar */}
      {(canApprove || canDisburse || canMarkOverdue || canRepay) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap gap-2">
            {canApprove && (
              <>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() =>
                    onAction(async () => {
                      const { data } = await api.patch(
                        `/loans/${loan._id}/approve`
                      );
                      onUpdated?.(data.data);
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors"
                >
                  <CheckCircle size={15} /> Approve Loan
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setRejectMode(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
                >
                  <XCircle size={15} /> Reject
                </button>
              </>
            )}

            {canDisburse && (
              <button
                type="button"
                disabled={processing}
                onClick={() =>
                  onAction(async () => {
                    const { data } = await api.post(
                      `/loans/${loan._id}/disburse`
                    );
                    onUpdated?.(data.data);
                  })
                }
                className="flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors"
              >
                <Send size={15} /> Disburse Funds
              </button>
            )}

            {canMarkOverdue && (
              <button
                type="button"
                disabled={processing}
                onClick={() =>
                  onAction(async () => {
                    const { data } = await api.post(
                      `/loans/${loan._id}/mark-overdue`
                    );
                    onUpdated?.(data.data);
                  })
                }
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-slate-50 transition-colors"
              >
                <AlertTriangle size={15} className="text-amber-600" /> Check
                Overdue / Penalties
              </button>
            )}

            {canRepay && (
              <>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => {
                    setForecloseOpen(false);
                    setPrepayOpen((p) => !p);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-900 hover:bg-blue-100 transition-colors"
                >
                  <Scissors size={15} /> Part-Prepay
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleToggleForeclose}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  <Landmark size={15} /> Foreclose Loan
                </button>
              </>
            )}
          </div>

          {canRepay && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-slate-600">
                Repayment Mode:
              </span>
              <select
                value={paymentMode}
                onChange={(e) => onPaymentModeChange(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 outline-none focus:border-blue-800"
              >
                <option value="cash">Cash</option>
                {loan.disbursementAccount && (
                  <option value="account_debit">Debit Savings A/C</option>
                )}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Part-Prepayment Panel */}
      {prepayOpen && canRepay && (
        <form
          onSubmit={handlePartPrepay}
          className="rounded-xl border border-blue-200 bg-white p-4 space-y-3 shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h4 className="text-sm font-semibold text-gray-900">
              Part-Prepayment (Principal Reduction)
            </h4>
            <button
              type="button"
              onClick={() => setPrepayOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={15} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Prepayment Amount (INR) * (Max &lt;{" "}
                {formatINR(loan.outstandingPrincipal)})
              </label>
              <input
                type="number"
                required
                min="100"
                step="0.01"
                value={prepayAmount}
                onChange={(e) => setPrepayAmount(e.target.value)}
                placeholder="e.g. 10000"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Schedule Recalculation Mode
              </label>
              <select
                value={prepayMode}
                onChange={(e) => setPrepayMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="reduce_tenure">
                  Shorten Tenure (Keep Existing EMI)
                </option>
                <option value="reduce_emi">
                  Lower Monthly EMI (Keep Remaining Tenure)
                </option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrepayOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-lg bg-blue-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {processing ? "Processing..." : "Apply Part-Prepayment"}
            </button>
          </div>
        </form>
      )}

      {/* Foreclosure Quote & Settlement Panel */}
      {forecloseOpen && canRepay && (
        <div className="rounded-xl border border-amber-200 bg-white p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h4 className="text-sm font-semibold text-gray-900">
              Early Loan Foreclosure Settlement Quote
            </h4>
            <button
              type="button"
              onClick={() => setForecloseOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={15} />
            </button>
          </div>

          {loadingQuote ? (
            <p className="text-xs text-slate-500">
              Calculating payoff quote...
            </p>
          ) : foreclosureQuote ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <div>
                  <span className="text-slate-500">Outstanding Principal</span>
                  <p className="font-mono font-semibold text-gray-900 tabular-nums">
                    {formatINR(foreclosureQuote.outstandingPrincipal)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">
                    Accrued Interest ({foreclosureQuote.elapsedDays}d)
                  </span>
                  <p className="font-mono font-medium text-gray-900 tabular-nums">
                    {formatINR(foreclosureQuote.accruedInterest)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Penalties + Fee</span>
                  <p className="font-mono font-medium text-amber-800 tabular-nums">
                    {formatINR(
                      (foreclosureQuote.unpaidPenalty || 0) +
                        (foreclosureQuote.foreclosureCharge || 0)
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Total Payoff</span>
                  <p className="font-mono text-sm font-bold text-blue-900 tabular-nums">
                    {formatINR(foreclosureQuote.totalPayable)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {foreclosureQuote.canWaiveFee ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={waiveForeclosureFee}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setWaiveForeclosureFee(checked);
                        loadForeclosureQuote(checked);
                      }}
                      className="rounded border-gray-300 accent-blue-900"
                    />
                    Waive foreclosure charge (
                    {foreclosureQuote.foreclosureChargePercent}% → 0%)
                  </label>
                ) : (
                  <span className="text-xs text-slate-500">
                    Collection Mode:{" "}
                    <strong>
                      {paymentMode === "account_debit"
                        ? "Debit Savings A/C"
                        : "Cash"}
                    </strong>
                  </span>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setForecloseOpen(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleConfirmForeclosure}
                    className="rounded-lg bg-amber-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-800 disabled:opacity-50"
                  >
                    {processing
                      ? "Settling..."
                      : "Confirm Foreclosure & Close Loan"}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}
    </>
  );
}
