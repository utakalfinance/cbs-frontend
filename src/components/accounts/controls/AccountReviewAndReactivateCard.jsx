export default function AccountReviewAndReactivateCard({
  selectedAccount,
  canApprove,
  isMakerSameAsCurrentUser,
  actionReason,
  onActionReasonChange,
  saving,
  onApproveOrReject,
  onReactivate,
}) {
  const isOperative = ["savings", "current"].includes(
    selectedAccount?.accountType
  );

  if (!isOperative || !canApprove) return null;

  if (selectedAccount?.status === "pending") {
    return (
      <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-semibold text-gray-900">
          Account Application Review (Maker-Checker)
        </h3>
        {(selectedAccount.customer?.pepFlag ||
          selectedAccount.customer?.riskCategory === "high") && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
            <strong>High-Risk / PEP Enhanced Due Diligence:</strong>{" "}
            {selectedAccount.eddRemarks || "EDD remarks missing."}
          </div>
        )}

        {isMakerSameAsCurrentUser ? (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            Maker-checker policy: you created this application, so another
            authorized checker must approve or reject it.
          </div>
        ) : (
          <>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700">
                Approval Remarks / Rejection Reason (required for rejection, min
                5 chars)
              </label>
              <input
                type="text"
                value={actionReason}
                onChange={(e) => onActionReasonChange(e.target.value)}
                placeholder="Enter verification note or rejection reason..."
                maxLength={300}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                disabled={saving}
                onClick={() => onApproveOrReject("approve")}
                className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
              >
                {saving ? "Processing..." : "Approve & Activate"}
              </button>

              <button
                disabled={saving}
                onClick={() => onApproveOrReject("reject")}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
              >
                {saving ? "Processing..." : "Reject Application"}
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (["inactive", "dormant"].includes(selectedAccount?.status)) {
    return (
      <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-semibold text-gray-900">
          Dormancy / Inactivity Reactivation (KYC Verified Required)
        </h3>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700">
            Reactivation Reason (min 5 characters) *
          </label>
          <input
            type="text"
            value={actionReason}
            onChange={(e) => onActionReasonChange(e.target.value)}
            placeholder="Customer re-KYC confirmed in branch..."
            maxLength={300}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          disabled={saving}
          onClick={onReactivate}
          className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
        >
          {saving ? "Reactivating..." : "Reactivate Account"}
        </button>
      </div>
    );
  }

  return null;
}
