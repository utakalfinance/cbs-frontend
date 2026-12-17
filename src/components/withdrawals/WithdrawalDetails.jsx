import { useState } from "react";
import { Ban, CheckCircle, Printer, RotateCcw, XCircle } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import usePermission from "../../hooks/usePermission";
import { useToast } from "../../hooks/useToast";
import api from "../../lib/api";
import BrandMark from "../common/BrandMark";
import StatusBadge from "../common/StatusBadge";
import { amountToIndianWords } from "../../utils/numberToWords";
import {
  formatDateTime as formatDate,
  formatINR as formatAmount,
} from "../../utils/formatters";

export default function WithdrawalDetails({ withdrawal, onUpdated, onClose }) {
  const { user } = useAuth();
  const { can } = usePermission();
  const toast = useToast();

  const [actionMode, setActionMode] = useState(null); // "reject" | "cancel" | "reverse" | "rejectReversal" | null
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  if (!withdrawal) return null;

  const makerId = withdrawal.initiatedBy?._id || withdrawal.initiatedBy;
  const currentUserId = user?.id || user?._id;
  const isMaker = Boolean(makerId && currentUserId && makerId === currentUserId);
  const blockedByMakerChecker = isMaker && user?.role !== "super_admin";
  const isPending = withdrawal.status === "pending";

  const canApprove =
    can("withdrawals.approve") && isPending && !blockedByMakerChecker;

  const canReject =
    can("withdrawals.reject") && isPending && !blockedByMakerChecker;

  const canCancel =
    can("withdrawals.create") && withdrawal.status === "pending" && isMaker;

  const isReversalPending =
    withdrawal.status === "approved" && withdrawal.reversalStatus === "pending";
  const reversalMakerId =
    withdrawal.reversalRequestedBy?._id || withdrawal.reversalRequestedBy;
  const isReversalMaker = Boolean(
    reversalMakerId && currentUserId && reversalMakerId === currentUserId
  );
  const blockedReversalByMakerChecker =
    isReversalMaker && user?.role !== "super_admin";

  const canReverse =
    can("withdrawals.reverse") &&
    withdrawal.status === "approved" &&
    withdrawal.ledgerPosted &&
    withdrawal.reversalStatus !== "pending";

  const canApproveReversal =
    can("withdrawals.reverse") && isReversalPending && !blockedReversalByMakerChecker;
  const canRejectReversal =
    can("withdrawals.reverse") && isReversalPending && !blockedReversalByMakerChecker;

  const handleApprove = async () => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(`/withdrawals/${withdrawal._id}/approve`);
      onUpdated?.(data.data);
      toast.success(data?.message || "Withdrawal approved and posted to ledger.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve withdrawal");
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveReversal = async () => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(
        `/withdrawals/${withdrawal._id}/reverse/approve`
      );
      onUpdated?.(data.data);
      toast.success(data?.message || "Withdrawal reversal approved.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve reversal");
    } finally {
      setProcessing(false);
    }
  };

  const handleReasonSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please enter a reason.");
      return;
    }

    const endpointMap = {
      reject: `/withdrawals/${withdrawal._id}/reject`,
      cancel: `/withdrawals/${withdrawal._id}/cancel`,
      reverse: `/withdrawals/${withdrawal._id}/reverse`,
      rejectReversal: `/withdrawals/${withdrawal._id}/reverse/reject`,
    };
    const bodyMap = {
      reject: { rejectionReason: reason.trim() },
      cancel: { cancellationReason: reason.trim() },
      reverse: { reversalReason: reason.trim() },
      rejectReversal: { rejectionReason: reason.trim() },
    };

    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(
        endpointMap[actionMode],
        bodyMap[actionMode]
      );
      setActionMode(null);
      setReason("");
      onUpdated?.(data.data);
      toast.success(data?.message || "Withdrawal updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || `Failed to ${actionMode} withdrawal`
      );
    } finally {
      setProcessing(false);
    }
  };

  const resolvedCustomer = withdrawal.customer || withdrawal.account?.customer;
  const resolvedBranch = withdrawal.account?.branch;
  const isSelfApproved = Boolean(
    withdrawal.initiatedBy?._id &&
      withdrawal.approvedBy?._id &&
      withdrawal.initiatedBy._id === withdrawal.approvedBy._id
  );

  const panBadgeMap = {
    pan_on_file: `PAN Verified (${withdrawal.panReference || "On File"})`,
    pan_provided: `PAN Declared (${withdrawal.panReference || "-"})`,
    form_60: "Form 60 Recorded",
  };

  const rows = [
    ["Withdrawal Reference", withdrawal.withdrawalReference],
    ["Receipt Number", withdrawal.receiptNumber || "Issued on approval"],
    ["Status", (withdrawal.status || "-").toUpperCase()],
    ["Withdrawal Mode", (withdrawal.withdrawalMode || "-").toUpperCase()],
    ["Amount", formatAmount(withdrawal.amount)],
    ["Amount in Words", amountToIndianWords(withdrawal.amount) || "-"],
    ["Account Number", withdrawal.account?.accountNumber || "-"],
    [
      "Branch",
      resolvedBranch
        ? `${resolvedBranch.branchName} (${resolvedBranch.branchCode})`
        : "-",
    ],
    ["Customer", resolvedCustomer?.fullName || "Unlinked Customer"],
    ["Customer Code", resolvedCustomer?.customerCode || "-"],
    [
      "Payee / Collector",
      withdrawal.payeeName
        ? `${withdrawal.payeeName}${withdrawal.isThirdParty ? " (Bearer / Third Party)" : ""}`
        : "-",
    ],
    [
      "Signature Verification",
      withdrawal.signatureVerified
        ? "Verified against Specimen Signature"
        : "Not Recorded",
    ],
    ["Initiated By", withdrawal.initiatedBy?.name || "-"],
    ["Created At", formatDate(withdrawal.createdAt)],
    ["Approved By", withdrawal.approvedBy?.name || "-"],
    ["Approved At", formatDate(withdrawal.approvedAt)],
    ["Ledger Transaction", withdrawal.transaction?.referenceNumber || "-"],
  ];

  if (withdrawal.isThirdParty) {
    if (withdrawal.collectorPhone) {
      rows.push(["Collector Mobile", withdrawal.collectorPhone]);
    }
    if (withdrawal.collectorIdType || withdrawal.collectorIdNumber) {
      rows.push([
        "Collector ID",
        `${(withdrawal.collectorIdType || "ID").replaceAll("_", " ").toUpperCase()} ${withdrawal.collectorIdNumber || ""}`.trim(),
      ]);
    }
  }

  if (withdrawal.panDeclaration && withdrawal.panDeclaration !== "not_required") {
    rows.push([
      "PAN / Rule 114B Check",
      panBadgeMap[withdrawal.panDeclaration] || withdrawal.panDeclaration,
    ]);
  }

  if (withdrawal.withdrawalMode === "cheque") {
    rows.push(["Cheque Number", withdrawal.chequeNumber || "-"]);
    if (withdrawal.chequeDate) {
      rows.push([
        "Cheque Date",
        new Date(withdrawal.chequeDate).toLocaleDateString("en-IN"),
      ]);
    }
    if (withdrawal.chequeBearerType) {
      rows.push([
        "Cheque Payee Type",
        withdrawal.chequeBearerType.toUpperCase(),
      ]);
    }
  }

  if (withdrawal.withdrawalMode === "transfer") {
    if (withdrawal.transferRail) {
      rows.push(["Payout Instrument", withdrawal.transferRail.toUpperCase()]);
    }
    if (withdrawal.payoutReference) {
      rows.push(["DD / UTR Ref", withdrawal.payoutReference]);
    }
    if (withdrawal.beneficiaryBank) {
      rows.push(["Beneficiary Bank", withdrawal.beneficiaryBank]);
    }
    if (withdrawal.beneficiaryAccount || withdrawal.beneficiaryIfsc) {
      rows.push([
        "Beneficiary Account / IFSC",
        `${withdrawal.beneficiaryAccount || "-"}${withdrawal.beneficiaryIfsc ? ` (${withdrawal.beneficiaryIfsc})` : ""}`,
      ]);
    }
  }

  if (withdrawal.rejectionReason) {
    rows.push(["Rejection Reason", withdrawal.rejectionReason]);
  }

  if (withdrawal.cancellationReason) {
    rows.push(["Cancellation Reason", withdrawal.cancellationReason]);
  }

  if (withdrawal.reversalStatus && withdrawal.reversalStatus !== "none") {
    rows.push([
      "Reversal Status",
      withdrawal.reversalStatus.replaceAll("_", " "),
    ]);
  }
  if (withdrawal.reversalRequestedBy?.name) {
    rows.push(["Reversal Requested By", withdrawal.reversalRequestedBy.name]);
  }
  if (withdrawal.reversalReason) {
    rows.push(
      ["Reversal Reason", withdrawal.reversalReason],
      [
        "Reversal Transaction",
        withdrawal.reversalTransaction?.referenceNumber || "-",
      ]
    );
  }
  if (withdrawal.reversalRejectionReason) {
    rows.push([
      "Reversal Rejection Reason",
      withdrawal.reversalRejectionReason,
    ]);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div
        id="printable-withdrawal-voucher"
        className="space-y-3.5 print:rounded-none print:border print:border-slate-300 print:p-6"
      >
        {/* Top Voucher Summary Strip */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <BrandMark className="h-7 w-7 rounded-md" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-900">
                New Utkal Finance Ltd. — Withdrawal Voucher
              </p>
            </div>
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
              {formatAmount(withdrawal.amount)}
            </p>
            <p className="text-xs text-slate-500">
              {amountToIndianWords(withdrawal.amount)}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <StatusBadge status={withdrawal.status} />
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-slate-700">
                {String(withdrawal.withdrawalMode || "cash").replaceAll("_", " ")}
              </span>
            </div>
            {withdrawal.receiptNumber && (
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Printer size={13} />
                Print Receipt
              </button>
            )}
          </div>
        </div>

        {/* Structured Voucher Fields */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[13px]">
          {rows
            .filter(
              ([label]) =>
                ![
                  "Status",
                  "Withdrawal Mode",
                  "Amount",
                  "Amount in Words",
                ].includes(label)
            )
            .map(([label, value]) => {
              const isMono = /reference|number|code|transaction|utr|ifsc|cheque|pan|at$/i.test(
                label
              );
              return (
                <div
                  key={label}
                  className="border-b border-slate-100 pb-2"
                >
                  <dt className="text-[11px] font-medium text-slate-500">
                    {label}
                  </dt>
                  <dd
                    className={`mt-0.5 break-words text-slate-900 ${
                      isMono
                        ? "font-mono text-xs font-medium tabular-nums"
                        : "font-medium"
                    }`}
                  >
                    {value || "-"}
                  </dd>
                </div>
              );
            })}
        </dl>

        {Array.isArray(withdrawal.cashDenominations) &&
          withdrawal.cashDenominations.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Cash Denomination Dispense Breakdown
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                {withdrawal.cashDenominations.map((d) => (
                  <span
                    key={d.denomination}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700"
                  >
                    ₹{d.denomination} × {d.count} = ₹
                    {(d.denomination * d.count).toLocaleString("en-IN")}
                  </span>
                ))}
              </div>
            </div>
          )}

        {withdrawal.remarks && (
          <div className="border-t border-slate-200 pt-3 text-[13px]">
            <p className="text-[11px] font-medium text-slate-500">Remarks</p>
            <p className="mt-0.5 text-slate-800">{withdrawal.remarks}</p>
          </div>
        )}

        <div className="hidden print:flex justify-between pt-10 mt-6 border-t border-slate-300 text-xs text-slate-700">
          <div>
            <p className="border-t border-slate-500 pt-1 px-4">Payee / Collector Signature</p>
          </div>
          <div>
            <p className="border-t border-slate-500 pt-1 px-4">Teller / Authorised Signatory</p>
          </div>
        </div>
      </div>

      {isSelfApproved && (
        <div className="no-print rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          Audit note: Maker and Approver are the same user ({withdrawal.approvedBy?.name}) under Super Admin override.
        </div>
      )}

      {isReversalPending && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
          <p className="font-semibold">Pending Checker Approval for Reversal</p>
          <p>
            Requested by {withdrawal.reversalRequestedBy?.name || "Staff"}
            {withdrawal.reversalReason
              ? ` — Reason: ${withdrawal.reversalReason}`
              : ""}
          </p>
          {blockedReversalByMakerChecker && (
            <p className="text-amber-800 font-medium">
              Maker-Checker control: You requested this reversal, so a different authorized checker must approve or reject it.
            </p>
          )}
        </div>
      )}

      {actionMode && (
        <form
          onSubmit={handleReasonSubmit}
          className="rounded-lg border border-gray-200 bg-white p-4 space-y-3"
        >
          <label className="block text-sm font-medium text-gray-700">
            {actionMode === "reject"
              ? "Rejection Reason"
              : actionMode === "rejectReversal"
                ? "Reversal Rejection Reason"
                : actionMode === "cancel"
                  ? "Cancellation Reason"
                  : "Reversal Request Reason"}
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            maxLength={500}
            required
            placeholder={`Enter ${actionMode} reason...`}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setActionMode(null);
                setReason("");
              }}
              className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {processing
                ? "Processing..."
                : actionMode === "reject"
                  ? "Confirm Reject"
                  : actionMode === "rejectReversal"
                    ? "Confirm Reject Reversal"
                    : actionMode === "cancel"
                      ? "Confirm Cancel"
                      : "Submit Reversal Request"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        {isPending && blockedByMakerChecker && (
          <div className="w-full rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 mb-2">
            Maker-Checker control: You initiated this withdrawal, so another authorized checker must approve or reject it (or you may cancel it).
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {canApprove && (
            <button
              type="button"
              onClick={handleApprove}
              disabled={processing}
              className="flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              <CheckCircle size={16} />
              Approve & Post
            </button>
          )}

          {canReject && (
            <button
              type="button"
              onClick={() => {
                setActionMode("reject");
                setReason("");
              }}
              disabled={processing}
              className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              <XCircle size={16} />
              Reject
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => {
                setActionMode("cancel");
                setReason("");
              }}
              disabled={processing}
              className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <Ban size={16} />
              Cancel Request
            </button>
          )}

          {canApproveReversal && (
            <button
              type="button"
              onClick={handleApproveReversal}
              disabled={processing}
              className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <CheckCircle size={16} />
              Approve Reversal
            </button>
          )}

          {canRejectReversal && (
            <button
              type="button"
              onClick={() => {
                setActionMode("rejectReversal");
                setReason("");
              }}
              disabled={processing}
              className="flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <XCircle size={16} />
              Reject Reversal
            </button>
          )}

          {canReverse && (
            <button
              type="button"
              onClick={() => {
                setActionMode("reverse");
                setReason("");
              }}
              disabled={processing}
              className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              <RotateCcw size={16} />
              Request Reversal
            </button>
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
