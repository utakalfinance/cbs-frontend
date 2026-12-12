import { useState } from "react";
import { CheckCircle2, UserCheck, XCircle } from "lucide-react";
import api from "../../lib/api";
import SideDrawer from "../common/SideDrawer";
import {
  batchStatusStyles,
  entryTypeLabels,
  formatDate,
  formatINR,
} from "./dailyCollectionsUtils";

export default function BatchDetailsDrawer({
  batch,
  canApprove,
  onClose,
  onError,
  onUpdated,
}) {
  const [cashHandedOver, setCashHandedOver] = useState(
    String((batch.totalAmountPaise || 0) / 100)
  );
  const [approvalRemarks, setApprovalRemarks] = useState("");
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingBatch, setProcessingBatch] = useState(false);

  const handleApproveBatch = async () => {
    try {
      setProcessingBatch(true);
      onError("");
      const { data } = await api.post(`/daily-collections/${batch._id}/approve`, {
        cashHandedOver,
        approvalRemarks,
      });
      onUpdated(data.data, data.message || "Collection batch approved and posted.");
    } catch (err) {
      onError(err.response?.data?.message || "Failed to approve collection batch");
    } finally {
      setProcessingBatch(false);
    }
  };

  const handleRejectBatch = async (e) => {
    e.preventDefault();
    try {
      setProcessingBatch(true);
      onError("");
      const { data } = await api.post(`/daily-collections/${batch._id}/reject`, {
        rejectionReason,
      });
      setRejectMode(false);
      onUpdated(data.data, data.message || "Batch rejected.");
    } catch (err) {
      onError(err.response?.data?.message || "Failed to reject collection batch");
    } finally {
      setProcessingBatch(false);
    }
  };

  return (
    <SideDrawer
      maxWidth="max-w-3xl"
      title={`Collection Batch ${batch.batchNumber}`}
      subtitle={`${batch.associateName}${
        batch.associateMemberId ? ` (${batch.associateMemberId})` : ""
      } • ${formatDate(batch.collectionDate)}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border bg-white p-4 text-xs">
          <div>
            <p className="text-gray-500">Status</p>
            <span
              className={`mt-1 inline-block rounded-full px-2.5 py-0.5 font-medium capitalize ${
                batchStatusStyles[batch.status] || ""
              }`}
            >
              {batch.status?.replaceAll("_", " ")}
            </span>
          </div>
          <div>
            <p className="text-gray-500">Total Collected</p>
            <p className="mt-1 text-base font-bold text-gray-900">
              {formatINR((batch.totalAmountPaise || 0) / 100)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Total Commission</p>
            <p className="mt-1 text-base font-bold text-blue-900">
              {formatINR((batch.totalCommissionPaise || 0) / 100)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Submitted By</p>
            <p className="mt-1 font-medium text-gray-900">
              {batch.submittedBy?.name || "-"}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border bg-white">
          <div className="border-b bg-gray-50 px-4 py-2.5 text-xs font-semibold text-gray-700">
            Collection Entries ({batch.entries?.length || 0})
          </div>
          <div className="divide-y divide-gray-100">
            {(batch.entries || []).map((entry) => (
              <div
                key={entry._id || entry.lineNumber}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-gray-900">
                    {entry.lineNumber}. {entry.customer?.fullName || "-"}{" "}
                    <span className="font-mono text-gray-500">
                      ({entry.customer?.customerCode || ""})
                    </span>
                  </p>
                  <p className="text-gray-600">
                    {entryTypeLabels[entry.entryType]} •{" "}
                    <span className="font-mono">{entry.targetRef}</span>
                    {entry.receiptRef ? ` • Slip: ${entry.receiptRef}` : ""}
                    {entry.postedReceiptNumber
                      ? ` • Posted Ref: ${entry.postedReceiptNumber}`
                      : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">
                    {formatINR((entry.amountPaise || 0) / 100)}
                  </p>
                  {entry.commissionPaise > 0 && (
                    <p className="text-[11px] text-blue-800">
                      Comm: {formatINR(entry.commissionPaise / 100)} (
                      {entry.commissionPercent}%)
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {batch.status === "pending_approval" && canApprove && (
          <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
            <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <UserCheck size={16} className="text-emerald-700" />
              Cashier / Manager EOD Cash Verification
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Physical Cash Received from Associate (INR) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={cashHandedOver}
                  onChange={(e) => setCashHandedOver(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Verification Remarks
                </label>
                <input
                  type="text"
                  value={approvalRemarks}
                  onChange={(e) => setApprovalRemarks(e.target.value)}
                  placeholder="Cash tally verified at counter"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={processingBatch}
                onClick={() => setRejectMode((p) => !p)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <XCircle size={14} />
                Reject
              </button>
              <button
                type="button"
                disabled={processingBatch}
                onClick={handleApproveBatch}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                <CheckCircle2 size={14} />
                {processingBatch
                  ? "Posting Entries..."
                  : "Verify Cash & Post All Entries"}
              </button>
            </div>

            {rejectMode && (
              <form onSubmit={handleRejectBatch} className="pt-2 border-t space-y-2">
                <input
                  type="text"
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Reason for rejecting batch (e.g. cash shortage / wrong receipt)..."
                  className="w-full rounded-lg border border-red-300 px-3 py-2 text-xs"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={processingBatch}
                    className="rounded-lg bg-red-700 px-4 py-1.5 text-xs font-medium text-white"
                  >
                    Confirm Reject
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </SideDrawer>
  );
}
