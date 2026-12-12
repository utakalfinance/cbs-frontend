export default function PayeeAndInstrumentFields({
  form,
  needsSignatureCheck,
  onChange,
}) {
  return (
    <>
      {/* Self vs Third-Party / Bearer Payee */}
      <div className="rounded-lg border border-gray-200 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-gray-700">
            Payee / Collector Details
          </span>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              name="isThirdParty"
              checked={form.isThirdParty}
              onChange={onChange}
              className="rounded border-gray-300"
            />
            <span>Bearer / Third-Party Collector</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Payee / Collector Name {form.isThirdParty ? "*" : ""}
            </label>
            <input
              type="text"
              name="payeeName"
              value={form.payeeName}
              onChange={onChange}
              required={form.isThirdParty}
              maxLength={120}
              placeholder="Full name of collector"
              className="w-full rounded-lg border border-gray-300 p-2 text-sm"
            />
          </div>

          {form.isThirdParty && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Collector Mobile *
                </label>
                <input
                  type="text"
                  name="collectorPhone"
                  value={form.collectorPhone}
                  onChange={onChange}
                  required={needsSignatureCheck}
                  maxLength={15}
                  placeholder="10-digit mobile"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Collector ID Proof Type
                </label>
                <select
                  name="collectorIdType"
                  value={form.collectorIdType}
                  onChange={onChange}
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                >
                  <option value="aadhaar">Aadhaar (Last 4 / Masked)</option>
                  <option value="pan">PAN Card</option>
                  <option value="driving_license">Driving License</option>
                  <option value="voter_id">Voter ID</option>
                  <option value="passport">Passport</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  ID Proof Reference
                </label>
                <input
                  type="text"
                  name="collectorIdNumber"
                  value={form.collectorIdNumber}
                  onChange={onChange}
                  maxLength={30}
                  placeholder="Masked ID / Ref #"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Cheque Withdrawal Fields */}
      {form.withdrawalMode === "cheque" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-gray-50 p-3 border border-gray-200">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Cheque Number *
            </label>
            <input
              type="text"
              name="chequeNumber"
              value={form.chequeNumber}
              onChange={onChange}
              required
              maxLength={30}
              placeholder="e.g. 500123"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Cheque Date
            </label>
            <input
              type="date"
              name="chequeDate"
              value={form.chequeDate}
              onChange={onChange}
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Cheque Payee Type
            </label>
            <select
              name="chequeBearerType"
              value={form.chequeBearerType}
              onChange={onChange}
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            >
              <option value="self">Self</option>
              <option value="bearer">Bearer</option>
              <option value="order">Order</option>
            </select>
          </div>
        </div>
      )}

      {/* DD / Banker's Cheque / Bank Transfer Payout Fields */}
      {form.withdrawalMode === "transfer" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 border border-gray-200">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Payout Instrument / Rail
            </label>
            <select
              name="transferRail"
              value={form.transferRail}
              onChange={onChange}
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            >
              <option value="dd">Demand Draft / Banker&apos;s Cheque</option>
              <option value="neft">NEFT Payout</option>
              <option value="rtgs">RTGS Payout</option>
              <option value="imps">IMPS Payout</option>
              <option value="internal">Internal Book Adjustment</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              DD / UTR / Instrument Ref
            </label>
            <input
              type="text"
              name="payoutReference"
              value={form.payoutReference}
              onChange={onChange}
              maxLength={64}
              placeholder="DD / UTR reference #"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Beneficiary Bank
            </label>
            <input
              type="text"
              name="beneficiaryBank"
              value={form.beneficiaryBank}
              onChange={onChange}
              maxLength={120}
              placeholder="Destination bank name"
              className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Beneficiary Account / IFSC
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                name="beneficiaryAccount"
                value={form.beneficiaryAccount}
                onChange={onChange}
                maxLength={40}
                placeholder="Account #"
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs font-mono"
              />
              <input
                type="text"
                name="beneficiaryIfsc"
                value={form.beneficiaryIfsc}
                onChange={onChange}
                maxLength={11}
                placeholder="IFSC"
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs font-mono uppercase"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
