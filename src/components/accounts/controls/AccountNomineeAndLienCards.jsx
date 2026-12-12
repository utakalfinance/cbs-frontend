export default function AccountNomineeAndLienCards({
  selectedAccount,
  canUpdate,
  saving,
  showNomineeEditor,
  onToggleNomineeEditor,
  nomineeOptOutEdit,
  onNomineeOptOutChange,
  nomineeEdit,
  onNomineeEditChange,
  nomineeReason,
  onNomineeReasonChange,
  onNomineeSave,
  lienAmountInput,
  onLienAmountChange,
  lienReasonInput,
  onLienReasonChange,
  onLienUpdate,
}) {
  if (!selectedAccount || !canUpdate) return null;

  const canEditNominee =
    selectedAccount.accountMode !== "corporate" &&
    !["closed", "rejected"].includes(selectedAccount.status);

  const canManageLien =
    ["savings", "current"].includes(selectedAccount.accountType) &&
    ["active", "inactive", "dormant", "frozen"].includes(selectedAccount.status);

  return (
    <>
      {canEditNominee && (
        <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              Nominee Governance (Form DA-1 / DA-2)
            </h3>
            <button
              type="button"
              onClick={onToggleNomineeEditor}
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              {showNomineeEditor
                ? "Hide Nominee Form"
                : "Edit Nominee / Opt-Out"}
            </button>
          </div>

          {showNomineeEditor && (
            <div className="rounded-xl border border-gray-200 bg-slate-50/70 p-4 space-y-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nomineeOptOutEdit}
                  onChange={(e) => onNomineeOptOutChange(e.target.checked)}
                  className="rounded border-gray-300 accent-blue-900"
                />
                Customer opts out of nomination
              </label>

              {!nomineeOptOutEdit && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={nomineeEdit.name}
                    onChange={(e) =>
                      onNomineeEditChange("name", e.target.value)
                    }
                    placeholder="Nominee Name *"
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                  <select
                    value={nomineeEdit.relationship}
                    onChange={(e) =>
                      onNomineeEditChange("relationship", e.target.value)
                    }
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Relationship *</option>
                    <option value="spouse">Spouse</option>
                    <option value="son">Son</option>
                    <option value="daughter">Daughter</option>
                    <option value="father">Father</option>
                    <option value="mother">Mother</option>
                    <option value="brother">Brother</option>
                    <option value="sister">Sister</option>
                    <option value="other">Other</option>
                  </select>
                  <input
                    type="date"
                    value={nomineeEdit.dateOfBirth}
                    onChange={(e) =>
                      onNomineeEditChange("dateOfBirth", e.target.value)
                    }
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={nomineeEdit.mobile}
                    onChange={(e) =>
                      onNomineeEditChange("mobile", e.target.value)
                    }
                    placeholder="Nominee Mobile (10 digits)"
                    maxLength={10}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={nomineeEdit.address}
                    onChange={(e) =>
                      onNomineeEditChange("address", e.target.value)
                    }
                    placeholder="Nominee Address"
                    className="sm:col-span-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={nomineeEdit.guardianName}
                    onChange={(e) =>
                      onNomineeEditChange("guardianName", e.target.value)
                    }
                    placeholder="Guardian Name (required if nominee < 18)"
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={nomineeEdit.guardianRelationship}
                    onChange={(e) =>
                      onNomineeEditChange("guardianRelationship", e.target.value)
                    }
                    placeholder="Guardian Relationship"
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              )}

              <input
                type="text"
                value={nomineeReason}
                onChange={(e) => onNomineeReasonChange(e.target.value)}
                placeholder="Reason / customer request reference (min 5 chars) *"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              />

              <button
                type="button"
                disabled={saving}
                onClick={onNomineeSave}
                className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Nominee Update"}
              </button>
            </div>
          )}
        </div>
      )}

      {canManageLien && (
        <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">
            Lien / Earmark Hold Management
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700">
                Lien Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={lienAmountInput}
                onChange={(e) => onLienAmountChange(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700">
                Lien Reason (min 5 chars) *
              </label>
              <input
                type="text"
                value={lienReasonInput}
                onChange={(e) => onLienReasonChange(e.target.value)}
                placeholder="Loan collateral, cheque hold, legal order..."
                maxLength={300}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={saving}
              onClick={() => onLienUpdate(null)}
              className="rounded-lg border border-blue-700 px-3 py-2 text-sm font-medium text-blue-800 hover:bg-blue-50 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Update Lien"}
            </button>
            {(selectedAccount.lienAmountPaise || 0) > 0 && (
              <button
                disabled={saving}
                onClick={() => onLienUpdate(0)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Release Lien (₹0)
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
