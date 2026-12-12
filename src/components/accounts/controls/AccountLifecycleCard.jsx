import { ALLOWED_NEXT_STATUSES } from "./accountsPageUtils";

export default function AccountLifecycleCard({
  selectedAccount,
  canUpdate,
  saving,
  actionReason,
  onActionReasonChange,
  freezeType,
  onFreezeTypeChange,
  onStatusChange,
  settlementMode,
  onSettlementModeChange,
  targetAccountId,
  onTargetAccountIdChange,
  activeTransferTargets,
  onCloseAndSettle,
}) {
  const nextStatuses = ALLOWED_NEXT_STATUSES[selectedAccount?.status];

  if (
    !["savings", "current"].includes(selectedAccount?.accountType) ||
    !canUpdate ||
    !nextStatuses?.length
  ) {
    return null;
  }

  return (
    <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
      <h3 className="text-sm font-semibold text-gray-900">
        Account Lifecycle Controls
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700">
            Mandatory Reason (min 5 characters) *
          </label>
          <input
            type="text"
            value={actionReason}
            onChange={(e) => onActionReasonChange(e.target.value)}
            placeholder="Reason for freeze, unfreeze, or closure..."
            maxLength={300}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {["active", "inactive", "dormant"].includes(selectedAccount.status) && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Freeze Type (when freezing)
            </label>
            <select
              value={freezeType}
              onChange={(e) => onFreezeTypeChange(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
            >
              <option value="total_freeze">
                Total Freeze (No Debits or Credits)
              </option>
              <option value="debit_freeze">Debit Freeze (Post No Debits)</option>
              <option value="credit_freeze">
                Credit Freeze (Post No Credits)
              </option>
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {nextStatuses.map((nextStatus) => (
          <button
            key={nextStatus}
            disabled={saving}
            onClick={() => onStatusChange(nextStatus)}
            className={`rounded-lg border px-3 py-2 text-sm capitalize disabled:opacity-50 ${
              nextStatus === "closed"
                ? "border-red-300 text-red-700 hover:bg-red-50"
                : "border-gray-300 hover:bg-gray-50"
            }`}
          >
            {saving
              ? "Updating..."
              : nextStatus === "active"
                ? "Unfreeze (Activate)"
                : nextStatus === "frozen"
                  ? "Freeze Account"
                  : "Close Account (₹0 Balance)"}
          </button>
        ))}
      </div>

      {(selectedAccount.balancePaise || 0) > 0 &&
        ["active", "inactive"].includes(selectedAccount.status) && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-3.5 space-y-3">
            <p className="text-xs font-semibold text-red-900">
              Settle Remaining Balance &amp; Close Account (Bypasses Min
              Balance)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-gray-700">
                  Payout Method
                </label>
                <select
                  value={settlementMode}
                  onChange={(e) => onSettlementModeChange(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="cash">Cash Payout</option>
                  <option value="transfer">Transfer to Active Account</option>
                </select>
              </div>

              {settlementMode === "transfer" && (
                <div>
                  <label className="mb-1 block text-xs text-gray-700">
                    Destination Account
                  </label>
                  <select
                    value={targetAccountId}
                    onChange={(e) => onTargetAccountIdChange(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Select destination account</option>
                    {activeTransferTargets.map((acc) => (
                      <option key={acc._id} value={acc._id}>
                        {acc.accountNumber} —{" "}
                        {acc.customer?.fullName || "Customer"}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <button
              disabled={saving}
              onClick={onCloseAndSettle}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
            >
              {saving ? "Settling..." : "Settle Balance & Close Account"}
            </button>
          </div>
        )}
    </div>
  );
}
