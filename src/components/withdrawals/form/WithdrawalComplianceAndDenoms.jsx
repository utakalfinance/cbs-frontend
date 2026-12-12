import { CheckCircle2, FileSignature, ShieldCheck } from "lucide-react";
import { DENOMINATIONS, formatBalance } from "./withdrawalFormUtils";

export default function WithdrawalComplianceAndDenoms({
  selectedAccount,
  needsSignatureCheck,
  balanceInfo,
  form,
  onChange,
  showDenomTally,
  onToggleDenomTally,
  hasDenomInput,
  tallyMatches,
  tallyTotal,
  numericAmount,
  onSyncTallyToAmount,
  denominations,
  onDenominationChange,
  requiresPanCompliance,
  hasCustomerPan,
  customerInfo,
}) {
  return (
    <>
      {/* Teller Specimen Signature & Photo Check */}
      {selectedAccount && needsSignatureCheck && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
              <FileSignature size={15} className="text-indigo-700" />
              <span>Customer Photo &amp; Specimen Signature Verification</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span
                className={`rounded px-2 py-0.5 font-medium ${
                  balanceInfo?.customer?.hasPhotoOnFile
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Photo:{" "}
                {balanceInfo?.customer?.hasPhotoOnFile
                  ? "On File"
                  : "Not Uploaded"}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-medium ${
                  balanceInfo?.customer?.hasSignatureOnFile
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Signature:{" "}
                {balanceInfo?.customer?.hasSignatureOnFile
                  ? "On File"
                  : "Not Uploaded"}
              </span>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              name="signatureVerified"
              checked={form.signatureVerified}
              onChange={onChange}
              className="rounded border-gray-300"
            />
            <span>
              I confirm customer Photo &amp; Specimen Signature match the
              withdrawal voucher / cheque.
            </span>
          </label>
        </div>
      )}

      {/* Cash Payout Denomination Sheet */}
      {form.withdrawalMode === "cash" && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleDenomTally}
              className="text-xs font-semibold text-blue-800 hover:underline"
            >
              {showDenomTally
                ? "Hide Cash Denomination Dispense Sheet"
                : "+ Add Cash Denomination Dispense Tally"}
            </button>

            {hasDenomInput && (
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    tallyMatches ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  Tally: {formatBalance(tallyTotal)}{" "}
                  {tallyMatches
                    ? "✓"
                    : `(Diff: ${formatBalance(numericAmount - tallyTotal)})`}
                </span>
                {!tallyMatches && tallyTotal > 0 && (
                  <button
                    type="button"
                    onClick={onSyncTallyToAmount}
                    className="rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-50"
                  >
                    Set Amount
                  </button>
                )}
              </div>
            )}
          </div>

          {showDenomTally && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {DENOMINATIONS.map((denom) => (
                <div
                  key={denom}
                  className="rounded border border-gray-200 bg-white p-1.5"
                >
                  <label className="block text-[11px] font-semibold text-gray-600">
                    ₹{denom} ×
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={denominations[denom]}
                    onChange={(e) => onDenominationChange(denom, e.target.value)}
                    placeholder="0"
                    className="mt-0.5 w-full text-xs font-mono outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* High-Value Cash Payout Compliance (>= 50,000) */}
      {requiresPanCompliance && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <ShieldCheck size={15} />
            <span>High-Value Cash Payout Check (Withdrawal ≥ ₹50,000)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-amber-900 mb-1">
                PAN Verification Method
              </label>
              <select
                name="panDeclaration"
                value={form.panDeclaration}
                onChange={onChange}
                className="w-full rounded-lg border border-amber-300 bg-white p-2 text-xs"
              >
                {hasCustomerPan && (
                  <option value="pan_on_file">
                    Use Customer Verified PAN ({customerInfo.panMasked})
                  </option>
                )}
                <option value="pan_provided">
                  Verify PAN on Counter Voucher
                </option>
                <option value="form_60">Form 60 / Exemption Recorded</option>
              </select>
            </div>

            {form.panDeclaration === "pan_provided" && (
              <div>
                <label className="block font-medium text-amber-900 mb-1">
                  PAN Number (10 chars)
                </label>
                <input
                  type="text"
                  name="panReference"
                  value={form.panReference}
                  onChange={onChange}
                  maxLength={10}
                  required
                  placeholder="ABCDE1234F"
                  className="w-full rounded-lg border border-amber-300 bg-white p-2 text-xs font-mono uppercase"
                />
              </div>
            )}

            {form.panDeclaration === "pan_on_file" && hasCustomerPan && (
              <div className="flex items-center gap-1.5 text-emerald-800 font-medium pt-4">
                <CheckCircle2 size={15} />
                <span>PAN {customerInfo.panMasked} verified on CIF</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
