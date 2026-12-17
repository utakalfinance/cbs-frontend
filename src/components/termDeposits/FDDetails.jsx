import { useMemo, useState } from "react";
import { Check, Copy, Lock, Printer, RefreshCw } from "lucide-react";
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
  renewed: {
    label: "Renewed",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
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

export default function FDDetails({ fd, onUpdated, onClose }) {
  const { can } = usePermission();
  const canManage = can("term_deposits.manage");

  const [nowTimestamp] = useState(() => Date.now());
  const [mode, setMode] = useState(null); // "close" | "renew" | null
  const [closureNotes, setClosureNotes] = useState("");
  const [renewTenure, setRenewTenure] = useState(String(fd?.tenureMonths || 12));
  const [renewRate, setRenewRate] = useState(String(fd?.interestRate || 7.5));
  const [renewWithInterest, setRenewWithInterest] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const settlementEstimate = useMemo(() => {
    if (!fd) return null;
    const maturityDate = new Date(fd.maturityDate);
    const principalPaise =
      fd.principalPaise ?? Math.round((fd.principalAmount || 0) * 100);

    if (nowTimestamp >= maturityDate.getTime()) {
      const interestPaise =
        fd.expectedInterestPaise ??
        Math.max(0, Math.round(((fd.maturityAmount || 0) - (fd.principalAmount || 0)) * 100));
      const payoutPaise =
        fd.maturityAmountPaise ?? principalPaise + interestPaise;
      return {
        isMatured: true,
        elapsedDays: Math.max(
          0,
          Math.floor((nowTimestamp - new Date(fd.openedAt).getTime()) / (1000 * 60 * 60 * 24))
        ),
        effectiveRatePercent: fd.interestRate,
        penaltyRatePercent: 0,
        interest: interestPaise / 100,
        payout: payoutPaise / 100,
      };
    }

    const elapsedDays = Math.max(
      0,
      Math.floor((nowTimestamp - new Date(fd.openedAt).getTime()) / (1000 * 60 * 60 * 24))
    );

    if (elapsedDays < FD_MIN_INTEREST_DAYS) {
      return {
        isMatured: false,
        elapsedDays,
        effectiveRatePercent: 0,
        penaltyRatePercent: fd.interestRate,
        interest: 0,
        payout: principalPaise / 100,
      };
    }

    const effectiveRatePercent = Math.max(
      0,
      Number((fd.interestRate - FD_PREMATURE_PENALTY_RATE).toFixed(4))
    );
    const interestPaise = Math.round(
      principalPaise * (effectiveRatePercent / 100) * (elapsedDays / 365)
    );

    return {
      isMatured: false,
      elapsedDays,
      effectiveRatePercent,
      penaltyRatePercent: FD_PREMATURE_PENALTY_RATE,
      interest: interestPaise / 100,
      payout: (principalPaise + interestPaise) / 100,
    };
  }, [fd, nowTimestamp]);

  const renewPreview = useMemo(() => {
    if (!fd) return null;
    const tenure = Number.parseInt(renewTenure, 10);
    const rate = Number(renewRate);
    if (
      !Number.isInteger(tenure) ||
      tenure < 1 ||
      tenure > 120 ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 30
    ) {
      return null;
    }
    const basePaise = renewWithInterest
      ? fd.maturityAmountPaise ?? Math.round((fd.maturityAmount || 0) * 100)
      : fd.principalPaise ?? Math.round((fd.principalAmount || 0) * 100);
    const maturityPaise = Math.round(
      basePaise * Math.pow(1 + rate / 400, (tenure / 12) * 4)
    );
    return {
      newPrincipal: basePaise / 100,
      newMaturity: maturityPaise / 100,
      newInterest: Math.max(0, maturityPaise - basePaise) / 100,
    };
  }, [fd, renewTenure, renewRate, renewWithInterest]);

  if (!fd) return null;

  const isActive = fd.status === "active";
  const statusInfo = statusConfig[fd.status] || {
    label: fd.status?.replaceAll("_", " ") || "-",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
  };

  const expectedInterest = Math.max(
    0,
    (fd.maturityAmount || 0) - (fd.principalAmount || 0)
  );

  const daysRemaining = (() => {
    if (!fd.maturityDate) return null;
    const diffMs = new Date(fd.maturityDate).getTime() - nowTimestamp;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  })();

  const nominee = fd.account?.nominee;
  const nomineeText = nominee?.name
    ? nominee.relationship
      ? `${nominee.name} (${nominee.relationship.charAt(0).toUpperCase()}${nominee.relationship.slice(1)})`
      : nominee.name
    : "Not registered";

  const handleCloseFD = async (e) => {
    e.preventDefault();
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.post(`/term-deposits/fd/${fd._id}/close`, {
        closureNotes,
      });
      setMode(null);
      onUpdated?.(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to close Fixed Deposit");
    } finally {
      setProcessing(false);
    }
  };

  const handleRenewFD = async (e) => {
    e.preventDefault();
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.post(`/term-deposits/fd/${fd._id}/renew`, {
        tenureMonths: Number.parseInt(renewTenure, 10),
        interestRate: Number(renewRate),
        renewWithInterest,
      });
      setMode(null);
      onUpdated?.(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to renew Fixed Deposit");
    } finally {
      setProcessing(false);
    }
  };

  const rows = [
    { label: "FD Number", value: fd.fdNumber, mono: true, copyable: true },
    { label: "Receipt Number", value: fd.receiptNumber, mono: true, copyable: true },
    {
      label: "Linked Account",
      value: fd.account?.accountNumber,
      mono: true,
      copyable: true,
    },
    {
      label: "Customer",
      value: fd.customer
        ? `${fd.customer.fullName} (${fd.customer.customerCode})`
        : "-",
    },
    {
      label: "Interest Rate",
      value: `${fd.interestRate}% p.a. (${fd.compoundingFrequency || "quarterly"})`,
    },
    { label: "Tenure", value: `${fd.tenureMonths} months` },
    { label: "Opened On", value: formatDate(fd.openedAt) },
    { label: "Maturity Date", value: formatDate(fd.maturityDate) },
    { label: "Nominee", value: nomineeText },
    { label: "Auto-Renew", value: fd.autoRenew ? "Yes" : "No" },
  ];

  if (fd.payoutAmount !== null && fd.payoutAmount !== undefined) {
    rows.push(
      { label: "Settled / Payout Amount", value: formatINR(fd.payoutAmount) },
      { label: "Penalty Applied", value: `${fd.penaltyRateApplied || 0}%` },
      { label: "Closed On", value: formatDate(fd.closedAt) }
    );
  }
  if (fd.renewedFrom?.fdNumber) {
    rows.push({
      label: "Renewed From",
      value: fd.renewedFrom.fdNumber,
      mono: true,
      copyable: true,
    });
  }
  if (fd.renewedTo?.fdNumber) {
    rows.push({
      label: "Renewed To",
      value: fd.renewedTo.fdNumber,
      mono: true,
      copyable: true,
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div
        id="printable-fd-receipt"
        className="space-y-3.5 print:border print:border-slate-300 print:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9 rounded-md" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-900">
                  New Utkal Finance Ltd. — Fixed Deposit Certificate
                </p>
                <StatusBadge status={fd.status} label={statusInfo.label} />
              </div>
              <div className="mt-1 flex items-center gap-1">
                <p className="font-mono text-xs font-semibold text-slate-700">
                  {fd.fdNumber}
                </p>
                <CopyButton value={fd.fdNumber} />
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
            <p className="text-[11px] font-medium text-slate-500">Principal</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
              {formatINR(fd.principalAmount)}
            </p>
          </div>

          <div className="p-3">
            <p className="text-[11px] font-medium text-slate-500">
              Expected Maturity
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-blue-900">
              {formatINR(fd.maturityAmount)}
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
              {formatDate(fd.maturityDate)}
            </p>
            {isActive && daysRemaining !== null && (
              <p className="text-[11px] text-slate-500">
                {daysRemaining > 0
                  ? `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} remaining`
                  : "Matured — ready for settlement"}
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

      {mode === "close" && (
        <form
          onSubmit={handleCloseFD}
          className="rounded-xl border border-amber-200 bg-white p-4 space-y-3"
        >
          <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
            {settlementEstimate?.isMatured
              ? `FD has reached maturity (${formatDate(fd.maturityDate)}). Full contracted maturity payout applies.`
              : `Closing before ${formatDate(fd.maturityDate)} applies the documented premature closure rule (0% under 7 days; otherwise 1% rate penalty with simple interest).`}
          </p>

          {settlementEstimate && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs">
              <div>
                <p className="text-gray-500">Elapsed Days</p>
                <p className="mt-0.5 font-semibold text-gray-900">
                  {settlementEstimate.elapsedDays} days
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
            placeholder="Closure notes (optional)"
            className="w-full rounded-lg border border-gray-300 p-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {processing ? "Settling..." : "Confirm Close & Settle"}
            </button>
          </div>
        </form>
      )}

      {mode === "renew" && (
        <form
          onSubmit={handleRenewFD}
          className="rounded-xl border border-blue-200 bg-white p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                New Tenure (Months)
              </label>
              <input
                type="number"
                value={renewTenure}
                onChange={(e) => setRenewTenure(e.target.value)}
                min="1"
                max="120"
                required
                className="w-full rounded-lg border border-gray-300 p-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                New Rate (% p.a.)
              </label>
              <input
                type="number"
                value={renewRate}
                onChange={(e) => setRenewRate(e.target.value)}
                min="0"
                max="30"
                step="0.01"
                required
                className="w-full rounded-lg border border-gray-300 p-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={renewWithInterest}
              onChange={(e) => setRenewWithInterest(e.target.checked)}
            />
            Include accrued interest in new principal
          </label>

          {renewPreview && (
            <div className="grid grid-cols-3 gap-3 rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-xs">
              <div>
                <p className="text-blue-800/80">New Principal</p>
                <p className="mt-0.5 font-semibold text-blue-950">
                  {formatINR(renewPreview.newPrincipal)}
                </p>
              </div>
              <div>
                <p className="text-blue-800/80">Est. New Interest</p>
                <p className="mt-0.5 font-semibold text-blue-950">
                  {formatINR(renewPreview.newInterest)}
                </p>
              </div>
              <div>
                <p className="text-blue-800/80">Est. New Maturity</p>
                <p className="mt-0.5 font-bold text-blue-950">
                  {formatINR(renewPreview.newMaturity)}
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-md bg-blue-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {processing ? "Renewing..." : "Confirm Renewal"}
            </button>
          </div>
        </form>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="flex gap-2">
          {canManage && isActive && mode === null && (
            <>
              <button
                type="button"
                onClick={() => setMode("renew")}
                className="flex items-center gap-1.5 rounded-md bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                <RefreshCw size={15} />
                Renew FD
              </button>
              <button
                type="button"
                onClick={() => setMode("close")}
                className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
              >
                <Lock size={15} />
                Close / Settle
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
