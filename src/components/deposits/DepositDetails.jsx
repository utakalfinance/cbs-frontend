import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  CheckSquare,
  Printer,
  RotateCcw,
  XCircle,
} from "lucide-react";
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

export default function DepositDetails({ deposit, onUpdated, onClose }) {
  const { user } = useAuth();
  const { can } = usePermission();
  const toast = useToast();

  const [actionMode, setActionMode] = useState(null); // "reject" | "reverse" | "rejectReversal" | "clear" | "bounce" | null
  const [reason, setReason] = useState("");
  const [clearingReference, setClearingReference] = useState("");
  const [bounceCharge, setBounceCharge] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  if (!deposit) return null;

  const makerId = deposit.initiatedBy?._id || deposit.initiatedBy;
  const currentUserId = user?.id || user?._id;
  const isMaker = Boolean(makerId && currentUserId && makerId === currentUserId);
  const blockedByMakerChecker = isMaker && user?.role !== "super_admin";
  const isPending = ["pending", "verified"].includes(deposit.status);

  const canApprove =
    can("deposits.approve") && isPending && !blockedByMakerChecker;

  const canReject =
    can("deposits.reject") && isPending && !blockedByMakerChecker;

  const isReversalPending =
    deposit.status === "approved" && deposit.reversalStatus === "pending";
  const reversalMakerId =
    deposit.reversalRequestedBy?._id || deposit.reversalRequestedBy;
  const isReversalMaker = Boolean(
    reversalMakerId && currentUserId && reversalMakerId === currentUserId
  );
  const blockedReversalByMakerChecker =
    isReversalMaker && user?.role !== "super_admin";

  const canReverse =
    can("deposits.reverse") &&
    deposit.status === "approved" &&
    deposit.ledgerPosted &&
    deposit.reversalStatus !== "pending";

  const canApproveReversal =
    can("deposits.reverse") && isReversalPending && !blockedReversalByMakerChecker;
  const canRejectReversal =
    can("deposits.reverse") && isReversalPending && !blockedReversalByMakerChecker;

  const isPendingChequeClearing =
    deposit.paymentMode === "cheque" &&
    deposit.status === "approved" &&
    deposit.clearingStatus === "pending_clearing";

  const canManageClearing = can("deposits.approve") && isPendingChequeClearing;

  const handleApprove = async () => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(`/deposits/${deposit._id}/approve`);
      onUpdated?.(data.data);
      toast.success(data?.message || "Deposit approved and posted to ledger.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve deposit");
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveReversal = async () => {
    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(`/deposits/${deposit._id}/reverse/approve`);
      onUpdated?.(data.data);
      toast.success(data?.message || "Deposit reversal approved.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve reversal");
    } finally {
      setProcessing(false);
    }
  };

  const handleReasonSubmit = async (e) => {
    e.preventDefault();

    if (actionMode !== "clear" && !reason.trim()) {
      setError("Please enter a reason.");
      return;
    }

    let endpoint = `/deposits/${deposit._id}/reverse`;
    let body = { reversalReason: reason.trim() };

    if (actionMode === "reject") {
      endpoint = `/deposits/${deposit._id}/reject`;
      body = { rejectionReason: reason.trim() };
    } else if (actionMode === "rejectReversal") {
      endpoint = `/deposits/${deposit._id}/reverse/reject`;
      body = { rejectionReason: reason.trim() };
    } else if (actionMode === "clear") {
      endpoint = `/deposits/${deposit._id}/clear`;
      body = clearingReference.trim()
        ? { clearingReference: clearingReference.trim() }
        : {};
    } else if (actionMode === "bounce") {
      endpoint = `/deposits/${deposit._id}/bounce`;
      body = {
        bounceReason: reason.trim(),
        ...(bounceCharge !== "" && Number(bounceCharge) > 0
          ? { bounceCharge: Number(bounceCharge) }
          : {}),
      };
    }

    try {
      setProcessing(true);
      setError("");
      const { data } = await api.patch(endpoint, body);
      setActionMode(null);
      setReason("");
      setClearingReference("");
      setBounceCharge("");
      onUpdated?.(data.data);
      toast.success(data?.message || "Deposit updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Failed to ${actionMode} deposit`
      );
    } finally {
      setProcessing(false);
    }
  };

  const resolvedCustomer = deposit.customer || deposit.account?.customer;
  const resolvedBranch = deposit.account?.branch;
  const isSelfApproved = Boolean(
    deposit.initiatedBy?._id &&
      deposit.approvedBy?._id &&
      deposit.initiatedBy._id === deposit.approvedBy._id
  );

  const panBadgeMap = {
    pan_on_file: `PAN Verified (${deposit.panReference || "On File"})`,
    pan_provided: `PAN Declared (${deposit.panReference || "-"})`,
    form_60: "Form 60 Collected",
  };

  const rows = [
    ["Deposit Reference", deposit.depositReference],
    ["Receipt Number", deposit.receiptNumber || "Issued on approval"],
    ["Status", (deposit.status || "-").toUpperCase()],
    ["Payment Mode", (deposit.paymentMode || "-").toUpperCase()],
    ["Amount", formatAmount(deposit.amount)],
    ["Amount in Words", amountToIndianWords(deposit.amount) || "-"],
    ["Account Number", deposit.account?.accountNumber || "-"],
    [
      "Branch",
      resolvedBranch
        ? `${resolvedBranch.branchName} (${resolvedBranch.branchCode})`
        : "-",
    ],
    ["Customer", resolvedCustomer?.fullName || "Unlinked Customer"],
    ["Customer Code", resolvedCustomer?.customerCode || "-"],
    [
      "Depositor",
      deposit.depositorName
        ? `${deposit.depositorName}${deposit.isThirdParty ? " (Third Party)" : ""}`
        : "-",
    ],
    ["Initiated By", deposit.initiatedBy?.name || "-"],
    ["Created At", formatDate(deposit.createdAt)],
    ["Approved By", deposit.approvedBy?.name || "-"],
    ["Approved At", formatDate(deposit.approvedAt)],
    ["Ledger Transaction", deposit.transaction?.referenceNumber || "-"],
  ];

  if (deposit.isThirdParty) {
    if (deposit.depositorPhone) {
      rows.push(["Depositor Mobile", deposit.depositorPhone]);
    }
    if (deposit.depositorIdType || deposit.depositorIdNumber) {
      rows.push([
        "Depositor ID",
        `${(deposit.depositorIdType || "ID").replaceAll("_", " ").toUpperCase()} ${deposit.depositorIdNumber || ""}`.trim(),
      ]);
    }
  }

  if (deposit.panDeclaration && deposit.panDeclaration !== "not_required") {
    rows.push([
      "Rule 114B (PAN)",
      panBadgeMap[deposit.panDeclaration] || deposit.panDeclaration,
    ]);
  }

  if (deposit.paymentMode === "transfer") {
    if (deposit.transferRail) {
      rows.push(["Transfer Rail", deposit.transferRail.toUpperCase()]);
    }
    if (deposit.utrReference) {
      rows.push(["UTR / Instrument Ref", deposit.utrReference]);
    }
    if (deposit.remitterName) {
      rows.push(["Remitter Name", deposit.remitterName]);
    }
    if (deposit.remitterBank) {
      rows.push(["Remitting Bank", deposit.remitterBank]);
    }
  }

  if (deposit.paymentMode === "cheque") {
    rows.push(
      ["Cheque Number", deposit.chequeNumber || "-"],
      ["Bank Name", deposit.bankName || "-"],
      [
        "Cheque Date",
        deposit.chequeDate
          ? new Date(deposit.chequeDate).toLocaleDateString("en-IN")
          : "-",
      ],
      [
        "Clearing Status",
        deposit.clearingStatus
          ? deposit.clearingStatus.replaceAll("_", " ").toUpperCase()
          : "-",
      ]
    );
    if (deposit.drawerName) {
      rows.push(["Drawer Name", deposit.drawerName]);
    }
    if (deposit.chequeIfsc) {
      rows.push(["Drawee IFSC", deposit.chequeIfsc]);
    }
    if (deposit.clearingReference) {
      rows.push(["Clearing Reference", deposit.clearingReference]);
    }
    if (deposit.clearedAt) {
      rows.push(["Cleared At", formatDate(deposit.clearedAt)]);
    }
    if (deposit.bounceReason) {
      rows.push(["Bounce Reason", deposit.bounceReason]);
    }
    if ((deposit.bounceChargePaise || 0) > 0) {
      rows.push(["Bounce Fee", formatAmount(deposit.bounceChargePaise / 100)]);
    }
  }

  if (deposit.rejectionReason) {
    rows.push(["Rejection Reason", deposit.rejectionReason]);
  }

  if (deposit.reversalStatus && deposit.reversalStatus !== "none") {
    rows.push(["Reversal Status", deposit.reversalStatus.replaceAll("_", " ")]);
  }
  if (deposit.reversalRequestedBy?.name) {
    rows.push(["Reversal Requested By", deposit.reversalRequestedBy.name]);
  }
  if (deposit.reversalReason) {
    rows.push(
      ["Reversal Reason", deposit.reversalReason],
      ["Reversal Transaction", deposit.reversalTransaction?.referenceNumber || "-"]
    );
  }
  if (deposit.reversalRejectionReason) {
    rows.push(["Reversal Rejection Reason", deposit.reversalRejectionReason]);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div
        id="printable-deposit-voucher"
        className="space-y-3.5 print:rounded-none print:border print:border-slate-300 print:p-6"
      >
        {/* Top Voucher Summary Strip */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <BrandMark className="h-7 w-7 rounded-md" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-900">
                New Utkal Finance Ltd. — Deposit Receipt
              </p>
            </div>
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
              {formatAmount(deposit.amount)}
            </p>
            <p className="text-xs text-slate-500">
              {amountToIndianWords(deposit.amount)}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <StatusBadge status={deposit.status} />
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-slate-700">
                {String(deposit.paymentMode || "cash").replaceAll("_", " ")}
              </span>
            </div>
            {deposit.receiptNumber && (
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
                !["Status", "Payment Mode", "Amount", "Amount in Words"].includes(
                  label
                )
            )
            .map(([label, value]) => {
              const isMono = /reference|number|code|transaction|utr|ifsc|cheque|at$/i.test(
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

        {Array.isArray(deposit.cashDenominations) &&
          deposit.cashDenominations.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Cash Denomination Breakdown
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                {deposit.cashDenominations.map((d) => (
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

        {deposit.remarks && (
          <div className="border-t border-slate-200 pt-3 text-[13px]">
            <p className="text-[11px] font-medium text-slate-500">Remarks</p>
            <p className="mt-0.5 text-slate-800">{deposit.remarks}</p>
          </div>
        )}

        <div className="hidden print:flex justify-between pt-10 mt-6 border-t border-slate-300 text-xs text-slate-700">
          <div>
            <p className="border-t border-slate-500 pt-1 px-4">Depositor Signature</p>
          </div>
          <div>
            <p className="border-t border-slate-500 pt-1 px-4">Teller / Authorised Signatory</p>
          </div>
        </div>
      </div>

      {isSelfApproved && (
        <div className="no-print rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          Audit note: Maker and Approver are the same user ({deposit.approvedBy?.name}) under Super Admin override.
        </div>
      )}

      {isPendingChequeClearing && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          Cheque clearing in progress: funds are posted to Ledger Balance (GL 1004 Cheque Clearing Receivable) and held from Available / Withdrawable Balance until cleared or bounced.
        </div>
      )}

      {isReversalPending && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
          <p className="font-semibold">Pending Checker Approval for Reversal</p>
          <p>
            Requested by {deposit.reversalRequestedBy?.name || "Staff"}
            {deposit.reversalReason ? ` — Reason: ${deposit.reversalReason}` : ""}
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
          {actionMode === "clear" ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Clearing Reference (optional)
              </label>
              <input
                type="text"
                value={clearingReference}
                onChange={(e) => setClearingReference(e.target.value)}
                maxLength={64}
                placeholder="Auto-generated if left blank (e.g., CTS/NPCI ref)"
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
                    : actionMode === "bounce"
                      ? "Cheque Bounce / Return Reason"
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
              {actionMode === "bounce" && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Cheque Bounce Fee (INR, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={bounceCharge}
                    onChange={(e) => setBounceCharge(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  />
                </div>
              )}
            </>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setActionMode(null);
                setReason("");
                setClearingReference("");
                setBounceCharge("");
              }}
              className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50 ${
                actionMode === "clear"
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
                    : actionMode === "clear"
                      ? "Confirm Cheque Clear"
                      : actionMode === "bounce"
                        ? "Confirm Bounce"
                        : "Submit Reversal Request"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        {isPending && blockedByMakerChecker && (
          <div className="w-full rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 mb-2">
            Maker-Checker control: You created this deposit request, so a different authorized approver (e.g., Branch Manager or another Admin) must approve or reject it.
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

          {canManageClearing && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActionMode("clear");
                  setError("");
                }}
                disabled={processing}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckSquare size={16} />
                Clear Cheque
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionMode("bounce");
                  setReason("");
                  setBounceCharge("");
                  setError("");
                }}
                disabled={processing}
                className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <AlertTriangle size={16} />
                Bounce Cheque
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
