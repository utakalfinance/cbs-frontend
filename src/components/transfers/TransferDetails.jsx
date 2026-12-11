import { useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle,
  CheckSquare,
  Printer,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import usePermission from "../../hooks/usePermission";
import api from "../../lib/api";
import { amountToIndianWords } from "../../utils/numberToWords";

const formatAmount = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : "-";

export default function TransferDetails({ transfer, onUpdated, onClose }) {
  const { user } = useAuth();
  const { can } = usePermission();

  const [actionMode, setActionMode] = useState(null); // "reject" | "cancel" | "reverse" | "rejectReversal" | "settle" | "return" | null
  const [reason, setReason] = useState("");
  const [utrInput, setUtrInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  if (!transfer) return null;

  const makerId = transfer.initiatedBy?._id || transfer.initiatedBy;
  const currentUserId = user?.id || user?._id;
  const isMaker = Boolean(makerId && currentUserId && makerId === currentUserId);
  const blockedByMakerChecker = isMaker && user?.role !== "super_admin";
  const isPending = transfer.status === "pending";

  const canApprove =
    can("transfers.approve") && isPending && !blockedByMakerChecker;
  const canReject =
    can("transfers.reject") && isPending && !blockedByMakerChecker;
  const canCancel =
    can("transfers.create") && transfer.status === "pending" && isMaker;
  const isReversalPending =
    transfer.status === "approved" && transfer.reversalStatus === "pending";
  const reversalMakerId =
    transfer.reversalRequestedBy?._id || transfer.reversalRequestedBy;
  const isReversalMaker = Boolean(
    reversalMakerId && currentUserId && reversalMakerId === currentUserId
  );
  const blockedReversalByMakerChecker =
    isReversalMaker && user?.role !== "super_admin";

  const canReverse =
    can("transfers.reverse") &&
    transfer.status === "approved" &&
    transfer.ledgerPosted &&
    transfer.reversalStatus !== "pending";

  const canApproveReversal =
    can("transfers.reverse") && isReversalPending && !blockedReversalByMakerChecker;
  const canRejectReversal =
    can("transfers.reverse") && isReversalPending && !blockedReversalByMakerChecker;

  const isExternalQueued =
    transfer.paymentRail !== "internal" &&
    transfer.status === "approved" &&
    transfer.settlementStatus === "queued";

  const canManageSettlement = can("transfers.approve") && isExternalQueued;

  const handleApprove = async () => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(`/transfers/${transfer._id}/approve`);
      onUpdated?.(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve transfer");
      if (err.response?.data?.data) {
        onUpdated?.(err.response.data.data);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveReversal = async () => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(`/transfers/${transfer._id}/reverse/approve`);
      onUpdated?.(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve reversal");
    } finally {
      setProcessing(false);
    }
  };

  const handleReasonSubmit = async (e) => {
    e.preventDefault();
    if (actionMode !== "settle" && !reason.trim()) {
      setError("Please enter a reason.");
      return;
    }

    const endpointMap = {
      reject: `/transfers/${transfer._id}/reject`,
      cancel: `/transfers/${transfer._id}/cancel`,
      reverse: `/transfers/${transfer._id}/reverse`,
      rejectReversal: `/transfers/${transfer._id}/reverse/reject`,
      settle: `/transfers/${transfer._id}/settle`,
      return: `/transfers/${transfer._id}/return`,
    };
    const bodyMap = {
      reject: { rejectionReason: reason.trim() },
      cancel: { cancellationReason: reason.trim() },
      reverse: { reversalReason: reason.trim() },
      rejectReversal: { rejectionReason: reason.trim() },
      settle: utrInput.trim() ? { utrNumber: utrInput.trim() } : {},
      return: { returnReason: reason.trim() },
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
      setUtrInput("");
      onUpdated?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || `Failed to ${actionMode} transfer`
      );
    } finally {
      setProcessing(false);
    }
  };

  const isSelfApproved = Boolean(
    transfer.initiatedBy?._id &&
      transfer.approvedBy?._id &&
      transfer.initiatedBy._id === transfer.approvedBy._id
  );
  const srcBranch = transfer.fromAccount?.branch;
  const dstBranch = transfer.toAccount?.branch;

  const scopeLabels = {
    same_branch: "Same Branch",
    inter_branch: "Inter-Branch",
    external_simulated: "Outward Clearing",
  };

  const destinationLabel =
    transfer.paymentRail === "internal"
      ? `${transfer.toAccount?.accountNumber || "-"} (${transfer.toAccount?.customer?.fullName || "Internal"})`
      : transfer.paymentRail === "upi"
        ? `${transfer.externalRecipient?.name || "-"} (${transfer.externalRecipient?.upiId || "-"})`
        : `${transfer.externalRecipient?.name || "-"} • ${transfer.externalRecipient?.accountNumber || "-"} (${transfer.externalRecipient?.ifscCode || ""}${transfer.externalRecipient?.bankName ? ` • ${transfer.externalRecipient.bankName}` : ""})`;

  const rows = [
    ["Transfer Reference", transfer.transferReference],
    ["Receipt Number", transfer.receiptNumber || "Issued on approval"],
    ["Status", (transfer.status || "-").toUpperCase()],
    ["Payment Rail", transfer.paymentRail.toUpperCase()],
    [
      "Scope",
      scopeLabels[transfer.transferScope] ||
        transfer.transferScope?.replaceAll("_", " ") ||
        "-",
    ],
    ["Amount", formatAmount(transfer.amount)],
    ["Amount in Words", amountToIndianWords(transfer.amount) || "-"],
    [
      "Source Account",
      `${transfer.fromAccount?.accountNumber || "-"} (${transfer.fromAccount?.customer?.fullName || "Unlinked"})`,
    ],
    [
      "Source Branch",
      srcBranch ? `${srcBranch.branchName} (${srcBranch.branchCode})` : "-",
    ],
    ["Destination", destinationLabel],
    ...(transfer.paymentRail === "internal"
      ? [
          [
            "Destination Branch",
            dstBranch ? `${dstBranch.branchName} (${dstBranch.branchCode})` : "-",
          ],
        ]
      : []),
    ["Initiated By", transfer.initiatedBy?.name || "-"],
    ["Created At", formatDate(transfer.createdAt)],
    ["Approved By", transfer.approvedBy?.name || "-"],
    ["Approved At", formatDate(transfer.approvedAt)],
    ["Ledger Transaction", transfer.transaction?.referenceNumber || "-"],
  ];

  if (transfer.paymentRail !== "internal") {
    rows.push([
      "Settlement Status",
      transfer.settlementStatus
        ? transfer.settlementStatus.replaceAll("_", " ").toUpperCase()
        : "-",
    ]);
    rows.push([
      "Settlement GL",
      transfer.settlementStatus === "settled"
        ? "GL 1002 (Nostro / RBI Settlement)"
        : "GL 2004 (Outward Clearing Payable)",
    ]);
    if (transfer.utrNumber) {
      rows.push(["UTR / Switch Ref", transfer.utrNumber]);
    }
    if (transfer.settledAt) {
      rows.push(["Settled At", formatDate(transfer.settledAt)]);
    }
    if (transfer.returnReason) {
      rows.push(["Return Reason", transfer.returnReason]);
    }
  }

  if (transfer.failureReason) {
    rows.push(["Failure Reason", transfer.failureReason]);
  }
  if (transfer.rejectionReason) {
    rows.push(["Rejection Reason", transfer.rejectionReason]);
  }
  if (transfer.cancellationReason) {
    rows.push(["Cancellation Reason", transfer.cancellationReason]);
  }
  if (transfer.reversalStatus && transfer.reversalStatus !== "none") {
    rows.push(["Reversal Status", transfer.reversalStatus.replaceAll("_", " ")]);
  }
  if (transfer.reversalRequestedBy?.name) {
    rows.push(["Reversal Requested By", transfer.reversalRequestedBy.name]);
  }
  if (transfer.reversalReason) {
    rows.push(
      ["Reversal Reason", transfer.reversalReason],
      ["Reversal Transaction", transfer.reversalTransaction?.referenceNumber || "-"]
    );
  }
  if (transfer.reversalRejectionReason) {
    rows.push(["Reversal Rejection Reason", transfer.reversalRejectionReason]);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {transfer.simulationNote && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {transfer.simulationNote}
        </div>
      )}

      <div
        id="printable-transfer-voucher"
        className="rounded-xl border border-gray-200 bg-gray-50 p-4"
      >
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
              Utkal Bank —{" "}
              {["approved", "reversed"].includes(transfer.status)
                ? "Fund Transfer Advice / Receipt"
                : "Fund Transfer Request Record"}
            </p>
            <p className="text-sm font-mono text-gray-700">
              {transfer.transferReference}
              {srcBranch?.ifscCode ? ` • IFSC ${srcBranch.ifscCode}` : ""}
            </p>
          </div>

          {transfer.receiptNumber && (
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
            >
              <Printer size={14} />
              Print Advice
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="border-b border-gray-200/70 pb-2">
              <p className="text-xs text-gray-500">{label}</p>
              <p className="mt-0.5 font-medium text-gray-900 break-words">
                {value || "-"}
              </p>
            </div>
          ))}
        </div>

        {transfer.remarks && (
          <div className="mt-3 text-sm">
            <p className="text-xs text-gray-500">Remarks</p>
            <p className="mt-0.5 text-gray-800">{transfer.remarks}</p>
          </div>
        )}

        <div className="hidden print:flex justify-between pt-10 mt-6 border-t border-gray-300 text-xs text-gray-700">
          <div>
            <p className="border-t border-gray-500 pt-1 px-4">Remitter / Applicant Signature</p>
          </div>
          <div>
            <p className="border-t border-gray-500 pt-1 px-4">Authorised Bank Signatory</p>
          </div>
        </div>
      </div>

      {isSelfApproved && (
        <div className="no-print rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          Audit note: Maker and Approver are the same user ({transfer.approvedBy?.name}) under Super Admin override.
        </div>
      )}

      {isExternalQueued && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
          Queued for outward clearing: customer account is debited and funds are held in GL 2004 (Outward Clearing & Settlement Payable) pending final bank settlement (GL 1002) or rail return refund.
        </div>
      )}

      {isReversalPending && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
          <p className="font-semibold">Pending Checker Approval for Reversal</p>
          <p>
            Requested by {transfer.reversalRequestedBy?.name || "Staff"}
            {transfer.reversalReason ? ` — Reason: ${transfer.reversalReason}` : ""}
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
          {actionMode === "settle" ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                UTR / Settlement Reference (optional)
              </label>
              <input
                type="text"
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                maxLength={64}
                placeholder={transfer.utrNumber || "Enter bank UTR reference"}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              />
            </div>
          ) : (
            <>
              <label className="block text-sm font-medium text-gray-700">
                {actionMode === "reject"
                  ? "Rejection Reason"
                  : actionMode === "rejectReversal"
                    ? "Reversal Rejection Reason"
                    : actionMode === "cancel"
                      ? "Cancellation Reason"
                      : actionMode === "return"
                        ? "Rail Return / Failure Reason"
                        : "Reversal / Refund Request Reason"}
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
            </>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setActionMode(null);
                setReason("");
                setUtrInput("");
              }}
              className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={processing}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50 ${
                actionMode === "settle"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {processing
                ? "Processing..."
                : actionMode === "reject"
                  ? "Confirm Reject"
                  : actionMode === "rejectReversal"
                    ? "Confirm Reject Reversal"
                    : actionMode === "cancel"
                      ? "Confirm Cancel"
                      : actionMode === "settle"
                        ? "Confirm Settlement"
                        : actionMode === "return"
                          ? "Confirm Return & Refund"
                          : "Submit Reversal Request"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        {isPending && blockedByMakerChecker && (
          <div className="w-full rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 mb-2">
            Maker-Checker control: You initiated this transfer, so another authorized checker must approve or reject it (or you may cancel it).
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

          {canManageSettlement && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActionMode("settle");
                  setUtrInput(transfer.utrNumber || "");
                  setError("");
                }}
                disabled={processing}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckSquare size={16} />
                Mark Settled
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionMode("return");
                  setReason("");
                  setError("");
                }}
                disabled={processing}
                className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <AlertTriangle size={16} />
                Mark Returned / Refund
              </button>
            </>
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
