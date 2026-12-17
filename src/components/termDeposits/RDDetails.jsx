import { useMemo, useState } from "react";
import { AlertTriangle, Check, CheckCircle, Copy, Lock, Printer } from "lucide-react";
import api from "../../lib/api";
import usePermission from "../../hooks/usePermission";
import { useToast } from "../../hooks/useToast";
import BrandMark from "../common/BrandMark";
import StatusBadge from "../common/StatusBadge";
import { formatDate, formatINR } from "../../utils/formatters";

const FD_PREMATURE_PENALTY_RATE = 1.0;
const FD_MIN_INTEREST_DAYS = 7;

const statusConfig = {
  active: {
    label: "Active",
    badge: "bg-green-100 text-green-700 border-green-200",
  },
  matured: {
    label: "Matured",
    badge: "bg-blue-100 text-blue-700 border-blue-200",
  },
  premature_closed: {
    label: "Premature Closed",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
  },
};

function CopyButton({ value }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.info("Copied to clipboard", { duration: 2200 });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      className="no-print inline-flex items-center rounded p-1 text-gray-400 hover:bg-gray-200/70 hover:text-gray-700"
    >
      {copied ? (
        <Check size={13} className="text-emerald-600" />
      ) : (
        <Copy size={13} />
      )}
    </button>
  );
}

export default function RDDetails({ rd, onUpdated, onClose }) {
  const { can } = usePermission();
  const canPay = can("term_deposits.create");
  const canManage = can("term_deposits.manage");

  const [nowTimestamp] = useState(() => Date.now());
  const [processing, setProcessing] = useState(false);
  const [showClose, setShowClose] = useState(false);
  const [closureNotes, setClosureNotes] = useState("");
  const [error, setError] = useState("");

  const settlementEstimate = useMemo(() => {
    if (!rd) return null;
    const installments = rd.installments || [];
    const paidPrincipalPaise = installments
      .filter((i) => i.status === "paid")
      .reduce((sum, i) => sum + (i.amountPaise || 0), 0);
    const allPaid = installments.length > 0 && installments.every((i) => i.status === "paid");
    const isFullMaturity =
      allPaid && nowTimestamp >= new Date(rd.maturityDate).getTime();

    const elapsedDays = Math.max(
      0,
      Math.floor((nowTimestamp - new Date(rd.openedAt).getTime()) / (1000 * 60 * 60 * 24))
    );

    if (isFullMaturity) {
      const interestPaise =
        rd.expectedInterestPaise ??
        Math.max(0, (rd.maturityAmountPaise || 0) - paidPrincipalPaise);
      return {
        isFullMaturity: true,
        elapsedDays,
        effectiveRatePercent: rd.interestRate,
        paidPrincipal: paidPrincipalPaise / 100,
        interest: interestPaise / 100,
        payout: (paidPrincipalPaise + interestPaise) / 100,
      };
    }

    if (paidPrincipalPaise <= 0 || elapsedDays < FD_MIN_INTEREST_DAYS) {
      return {
        isFullMaturity: false,
        elapsedDays,
        effectiveRatePercent: 0,
        paidPrincipal: paidPrincipalPaise / 100,
        interest: 0,
        payout: paidPrincipalPaise / 100,
      };
    }

    const effectiveRatePercent = Math.max(
      0,
      Number((rd.interestRate - FD_PREMATURE_PENALTY_RATE).toFixed(4))
    );
    const interestPaise = Math.round(
      paidPrincipalPaise * (effectiveRatePercent / 100) * (elapsedDays / 365)
    );

    return {
      isFullMaturity: false,
      elapsedDays,
      effectiveRatePercent,
      paidPrincipal: paidPrincipalPaise / 100,
      interest: interestPaise / 100,
      payout: (paidPrincipalPaise + interestPaise) / 100,
    };
  }, [rd, nowTimestamp]);

  if (!rd) return null;

  const isActive = rd.status === "active";
  const installments = rd.installments || [];
  const paidCount = installments.filter((i) => i.status === "paid").length;
  const missedCount = installments.filter((i) => i.status === "missed").length;
  const totalDepositedSoFar =
    installments
      .filter((i) => i.status === "paid")
      .reduce((sum, i) => sum + (i.amountPaise || 0), 0) / 100;

  const statusInfo = statusConfig[rd.status] || {
    label: rd.status?.replaceAll("_", " ") || "-",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
  };

  const nominee = rd.account?.nominee;
  const nomineeText = nominee?.name
    ? nominee.relationship
      ? `${nominee.name} (${nominee.relationship.charAt(0).toUpperCase()}${nominee.relationship.slice(1)})`
      : nominee.name
    : "Not registered";

  const expectedInterest = Math.max(
    0,
    (rd.maturityAmount || 0) - (rd.monthlyInstallment || 0) * (rd.tenureMonths || 0)
  );

  const handlePayInstallment = async (installmentNumber) => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.post(
        `/term-deposits/rd/${rd._id}/installments/${installmentNumber}/pay`
      );
      onUpdated?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to pay RD installment"
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleMarkMissed = async () => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.post(
        `/term-deposits/rd/${rd._id}/mark-missed`
      );
      onUpdated?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to mark overdue installments"
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleCloseRD = async (e) => {
    e.preventDefault();
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.post(`/term-deposits/rd/${rd._id}/close`, {
        closureNotes,
      });
      setShowClose(false);
      onUpdated?.(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to close RD");
    } finally {
      setProcessing(false);
    }
  };

  const rows = [
    { label: "RD Number", value: rd.rdNumber, mono: true, copyable: true },
    { label: "Receipt Number", value: rd.receiptNumber, mono: true, copyable: true },
    {
      label: "Linked Account",
      value: rd.account?.accountNumber,
      mono: true,
      copyable: true,
    },
    {
      label: "Customer",
      value: rd.customer
        ? `${rd.customer.fullName} (${rd.customer.customerCode})`
        : "-",
    },
    { label: "Interest Rate", value: `${rd.interestRate}% p.a. (quarterly)` },
    { label: "Tenure", value: `${rd.tenureMonths} months` },
    { label: "Opened On", value: formatDate(rd.openedAt) },
    { label: "Maturity Date", value: formatDate(rd.maturityDate) },
    { label: "Nominee", value: nomineeText },
    {
      label: "Deposited So Far",
      value: `${formatINR(totalDepositedSoFar)} (${paidCount}/${rd.tenureMonths} paid${
        missedCount > 0 ? `, ${missedCount} missed` : ""
      })`,
    },
  ];

  if (rd.payoutAmount !== null && rd.payoutAmount !== undefined) {
    rows.push(
      { label: "Settled / Payout Amount", value: formatINR(rd.payoutAmount) },
      { label: "Closed On", value: formatDate(rd.closedAt) }
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div
        id="printable-rd-receipt"
        className="space-y-3.5 print:border print:border-slate-300 print:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9 rounded-md" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-900">
                  New Utkal Finance Ltd. — Recurring Deposit Certificate
                </p>
                <StatusBadge status={rd.status} label={statusInfo.label} />
              </div>
              <div className="mt-1 flex items-center gap-1">
                <p className="font-mono text-xs font-semibold text-slate-700">
                  {rd.rdNumber}
                </p>
                <CopyButton value={rd.rdNumber} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Printer size={13} />
            Print Receipt
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-lg border border-slate-200 bg-white">
          <div className="p-3">
            <p className="text-[11px] font-medium text-slate-500">
              Monthly Installment
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
              {formatINR(rd.monthlyInstallment)}
            </p>
            <p className="text-[11px] text-slate-500">
              {paidCount} of {rd.tenureMonths} paid
            </p>
          </div>

          <div className="p-3">
            <p className="text-[11px] font-medium text-slate-500">
              Expected Maturity
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-blue-900">
              {formatINR(rd.maturityAmount)}
            </p>
            <p className="text-[11px] font-medium text-emerald-700 tabular-nums">
              +{formatINR(expectedInterest)} interest
            </p>
          </div>

          <div className="p-3">
            <p className="text-[11px] font-medium text-slate-500">
              Maturity Date
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
              {formatDate(rd.maturityDate)}
            </p>
            {missedCount > 0 && (
              <p className="text-[11px] font-medium text-red-600">
                {missedCount} missed
              </p>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[13px]">
          {rows.map(({ label, value, mono, copyable }) => (
            <div key={label} className="border-b border-slate-100 pb-2">
              <dt className="text-[11px] font-medium text-slate-500">{label}</dt>
              <dd className="mt-0.5 flex items-center gap-1">
                <span
                  className={`text-slate-900 ${
                    mono
                      ? "font-mono text-xs font-medium tabular-nums"
                      : "font-medium"
                  }`}
                >
                  {value || "-"}
                </span>
                {copyable && <CopyButton value={value} />}
              </dd>
            </div>
          ))}
        </dl>

        <div className="hidden print:flex justify-between pt-10 mt-6 border-t border-slate-300 text-xs text-slate-700">
          <div>
            <p className="border-t border-slate-500 pt-1 px-4">Depositor Signature</p>
          </div>
          <div>
            <p className="border-t border-slate-500 pt-1 px-4">Authorised Signatory</p>
          </div>
        </div>
      </div>

      <div className="max-h-60 overflow-y-auto rounded-lg border border-gray-200">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Due Date</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Receipt</th>
              <th className="no-print px-3 py-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {installments.map((inst) => (
              <tr key={inst.installmentNumber} className="hover:bg-gray-50/70">
                <td className="px-3 py-2 font-medium">
                  #{inst.installmentNumber}
                </td>
                <td className="px-3 py-2">{formatDate(inst.dueDate)}</td>
                <td className="px-3 py-2">
                  {formatINR(inst.amountPaise / 100)}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 capitalize ${
                      inst.status === "paid"
                        ? "bg-green-100 text-green-700"
                        : inst.status === "missed"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {inst.status}
                  </span>
                </td>
                <td className="px-3 py-2 font-mono">
                  {inst.receiptNumber || "-"}
                </td>
                <td className="no-print px-3 py-2">
                  {isActive && canPay && inst.status !== "paid" && (
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() =>
                        handlePayInstallment(inst.installmentNumber)
                      }
                      className="flex items-center gap-1 rounded bg-blue-900 px-2.5 py-1 text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      <CheckCircle size={12} />
                      Pay
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showClose && (
        <form
          onSubmit={handleCloseRD}
          className="rounded-xl border border-amber-200 bg-white p-4 space-y-3"
        >
          <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
            {settlementEstimate?.isFullMaturity
              ? `All installments paid and RD has reached maturity (${formatDate(rd.maturityDate)}). Full maturity payout applies.`
              : `Closing early settles only the paid installments (${formatINR(settlementEstimate?.paidPrincipal || 0)}) with documented premature interest rules (0% under 7 days; otherwise 1% rate penalty).`}
          </p>

          {settlementEstimate && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs">
              <div>
                <p className="text-gray-500">Paid Principal</p>
                <p className="mt-0.5 font-semibold text-gray-900">
                  {formatINR(settlementEstimate.paidPrincipal)}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Effective Rate</p>
                <p className="mt-0.5 font-semibold text-gray-900">
                  {settlementEstimate.effectiveRatePercent}% p.a.
                </p>
              </div>
              <div>
                <p className="text-gray-500">Est. Interest</p>
                <p className="mt-0.5 font-semibold text-gray-900">
                  {formatINR(settlementEstimate.interest)}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Est. Payout</p>
                <p className="mt-0.5 font-bold text-amber-900">
                  {formatINR(settlementEstimate.payout)}
                </p>
              </div>
            </div>
          )}

          <input
            type="text"
            value={closureNotes}
            onChange={(e) => setClosureNotes(e.target.value)}
            placeholder="RD closure notes (optional)"
            className="w-full rounded-lg border border-gray-300 p-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowClose(false)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {processing ? "Closing..." : "Confirm Close & Settle"}
            </button>
          </div>
        </form>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="flex gap-2">
          {canManage && isActive && !showClose && (
            <>
              <button
                type="button"
                disabled={processing}
                onClick={handleMarkMissed}
                className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
              >
                <AlertTriangle size={15} />
                Check Missed Due Dates
              </button>
              <button
                type="button"
                onClick={() => setShowClose(true)}
                className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
              >
                <Lock size={15} />
                Close / Settle RD
              </button>
            </>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
}
