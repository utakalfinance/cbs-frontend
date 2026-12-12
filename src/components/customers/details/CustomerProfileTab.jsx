import { CheckCircle, XCircle } from "lucide-react";

export default function CustomerProfileTab({
  details,
  fields,
  branches,
  canApprove,
  canUnmaskPii,
  canManageLifecycle,
  saving,
  unmaskedPii,
  setUnmaskedPii,
  unmaskReason,
  setUnmaskReason,
  unmasking,
  onUnmaskPii,
  onActivateMembership,
  onApproveOnboarding,
  approvalRejectReason,
  setApprovalRejectReason,
  onRejectOnboarding,
  lifecycleTarget,
  setLifecycleTarget,
  lifecycleReason,
  setLifecycleReason,
  onLifecycleChange,
  transferBranchId,
  setTransferBranchId,
  transferReason,
  setTransferReason,
  onBranchTransfer,
}) {
  return (
    <div className="space-y-5">
      {details.membershipStatus !== "active" && canApprove && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-blue-950">
              Paid Membership Required (₹200)
            </h4>
            <p className="text-xs text-blue-800">
              Only active paid members can open Savings Accounts, FD, RD, or apply for Loans. Record in-branch ₹200 membership if not already synced from Utkal Finance website.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onActivateMembership}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            <CheckCircle size={14} />
            Activate ₹200 Membership
          </button>
        </div>
      )}

      {details.status === "pending_approval" && canApprove && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-amber-900">
                Maker-Checker Onboarding Approval Required
              </h4>
              <p className="text-xs text-amber-800">
                Review customer details before activating this CIF. A different officer from the creator must approve.
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={onApproveOnboarding}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-50"
            >
              <CheckCircle size={14} />
              Approve &amp; Activate
            </button>
          </div>
          <form onSubmit={onRejectOnboarding} className="flex flex-wrap gap-2">
            <input
              value={approvalRejectReason}
              onChange={(e) => setApprovalRejectReason(e.target.value)}
              required
              minLength={5}
              placeholder="Rejection reason (min 5 chars)..."
              className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              <XCircle size={14} />
              Reject Onboarding
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {fields.map(([label, value]) => (
          <div key={label} className="border-b pb-3">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-sm font-medium text-gray-800 mt-1 capitalize">
              {value || "Not provided"}
            </p>
          </div>
        ))}
      </div>

      {details.guardian?.name && (
        <div className="rounded-lg border bg-gray-50 p-3 text-xs text-gray-700">
          <strong>Guardian:</strong> {details.guardian.name} (
          {details.guardian.relationship})
          {details.guardian.phone ? ` • ${details.guardian.phone}` : ""}
        </div>
      )}

      {canUnmaskPii &&
        (details.hasAadhaar || details.hasPan || details.hasKycDocument) && (
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-gray-700">
                {unmaskedPii
                  ? "Unmasked PII active (logged in audit trail)"
                  : "Sensitive KYC numbers are masked by default"}
              </p>
              {unmaskedPii && (
                <button
                  type="button"
                  onClick={() => setUnmaskedPii(null)}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Re-mask
                </button>
              )}
            </div>
            {!unmaskedPii && (
              <form onSubmit={onUnmaskPii} className="flex flex-wrap gap-2">
                <input
                  value={unmaskReason}
                  onChange={(e) => setUnmaskReason(e.target.value)}
                  required
                  minLength={5}
                  placeholder="Reason for unmasking PII (min 5 chars)..."
                  className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={unmasking}
                  className="rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-100 disabled:opacity-50"
                >
                  {unmasking ? "Revealing..." : "Reveal PII"}
                </button>
              </form>
            )}
          </div>
        )}

      {canManageLifecycle && details.approvalStatus === "approved" && (
        <form
          onSubmit={onLifecycleChange}
          className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2"
        >
          <h4 className="text-sm font-semibold text-gray-900">
            Lifecycle Status Transition
          </h4>
          <div className="flex flex-wrap gap-2">
            <select
              value={lifecycleTarget}
              onChange={(e) => setLifecycleTarget(e.target.value)}
              className="rounded-lg border bg-white px-3 py-1.5 text-xs"
            >
              <option value="active">Active</option>
              <option value="dormant">Dormant</option>
              <option value="frozen">Frozen (AML / Hold)</option>
              <option value="deceased">Deceased</option>
              <option value="closed">Closed</option>
            </select>
            <input
              value={lifecycleReason}
              onChange={(e) => setLifecycleReason(e.target.value)}
              required
              minLength={5}
              placeholder="Mandatory reason (min 5 chars)..."
              className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              Update Status
            </button>
          </div>
          {details.statusReason && (
            <p className="text-xs text-gray-500">
              Last status note: {details.statusReason}
            </p>
          )}
        </form>
      )}

      {canApprove &&
        branches.length > 0 &&
        !["closed", "deceased"].includes(details.status) && (
          <form
            onSubmit={onBranchTransfer}
            className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2"
          >
            <h4 className="text-sm font-semibold text-gray-900">
              Home Branch Transfer (Audited)
            </h4>
            <div className="flex flex-wrap gap-2">
              <select
                required
                value={transferBranchId}
                onChange={(e) => setTransferBranchId(e.target.value)}
                className="rounded-lg border bg-white px-3 py-1.5 text-xs"
              >
                <option value="">Select destination branch</option>
                {branches
                  .filter(
                    (b) =>
                      String(b._id) !==
                      String(details.homeBranch?._id || details.homeBranch || "")
                  )
                  .map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.branchCode} - {b.branchName}
                    </option>
                  ))}
              </select>
              <input
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                required
                minLength={5}
                placeholder="Transfer reason (min 5 chars)..."
                className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                Transfer Branch
              </button>
            </div>
          </form>
        )}
    </div>
  );
}
