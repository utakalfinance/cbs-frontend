import { AlertTriangle, Landmark, ShieldCheck } from "lucide-react";
import SectionCard from "./SectionCard";
import { INPUT_CLASS, LABEL_CLASS, formatINR } from "./accountFormUtils";

export default function CustomerAndProductSection({
  customerSearch,
  onCustomerSearchChange,
  customerId,
  onCustomerChange,
  loadingCustomers,
  primaryOptions,
  selectedCustomer,
  hasPhotoDoc,
  hasSignatureDoc,
  requiresEdd,
  eddRemarks,
  onEddRemarksChange,
  accountType,
  onAccountTypeChange,
  isCorporate,
  isMinor,
  selectedProduct,
  savingsProductId,
  onSavingsProductChange,
  filteredProducts,
  accountMode,
  onAccountModeChange,
}) {
  return (
    <SectionCard
      icon={Landmark}
      title="Primary Customer, Account Type & Product Scheme"
      subtitle="Only active, approved, KYC-verified customers in your branch are eligible."
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <label className={LABEL_CLASS}>
            Search &amp; Select Primary Customer *
          </label>

          <input
            type="text"
            value={customerSearch}
            onChange={(e) => onCustomerSearchChange(e.target.value)}
            placeholder="Filter by customer name, code, or phone..."
            className={INPUT_CLASS}
          />

          <select
            value={customerId}
            onChange={onCustomerChange}
            className={INPUT_CLASS}
            required
            disabled={loadingCustomers && primaryOptions.length === 0}
          >
            <option value="">
              {loadingCustomers
                ? "Loading eligible customers..."
                : "Choose an approved KYC-verified customer"}
            </option>

            {primaryOptions.map((customer) => (
              <option key={customer._id} value={customer._id}>
                {customer.fullName} — {customer.customerCode} (
                {customer.customerType || "individual"})
                {customer.homeBranch?.branchCode
                  ? ` • ${customer.homeBranch.branchCode}`
                  : ""}
              </option>
            ))}
          </select>

          {!loadingCustomers && primaryOptions.length === 0 && (
            <p className="mt-1 text-xs text-amber-700">
              No matching approved &amp; KYC-verified customers found in your
              branch.
            </p>
          )}
        </div>

        {/* Photo / Signature & Risk Readiness Banner */}
        {selectedCustomer && (
          <div className="rounded-lg border border-gray-200 bg-slate-50/80 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium text-gray-800">
                <ShieldCheck size={15} className="text-blue-800" />
                <span>
                  Customer Type:{" "}
                  <strong className="capitalize">
                    {(selectedCustomer.customerType || "individual").replaceAll(
                      "_",
                      " "
                    )}
                  </strong>
                  {" • "}Risk:{" "}
                  <strong className="capitalize">
                    {selectedCustomer.riskCategory || "low"}
                  </strong>
                  {selectedCustomer.pepFlag ? " • PEP" : ""}
                </span>
              </div>
              {hasPhotoDoc !== null && (
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      hasPhotoDoc
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {hasPhotoDoc ? "Photo ✓" : "Missing Photo ✕"}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      hasSignatureDoc
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {hasSignatureDoc ? "Signature ✓" : "Missing Signature ✕"}
                  </span>
                </div>
              )}
            </div>

            {(hasPhotoDoc === false || hasSignatureDoc === false) && (
              <p className="text-red-700">
                Upload Photograph and Specimen Signature under Customers → KYC
                Documents before opening this account.
              </p>
            )}
          </div>
        )}

        {requiresEdd && (
          <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-900">
              <AlertTriangle size={15} />
              Enhanced Due Diligence (EDD) Required — High-Risk / PEP Customer
            </div>
            <textarea
              value={eddRemarks}
              onChange={(e) => onEddRemarksChange(e.target.value)}
              rows={2}
              maxLength={500}
              required
              placeholder="Document source of wealth, purpose of relationship, and senior compliance verification (min 10 chars)..."
              className={INPUT_CLASS}
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={LABEL_CLASS}>Account Type *</label>
            <select
              value={accountType}
              onChange={(e) => onAccountTypeChange(e.target.value)}
              className={INPUT_CLASS}
              disabled={isCorporate || isMinor}
            >
              {!isCorporate && (
                <option value="savings">Savings Account</option>
              )}
              {!isMinor && <option value="current">Current Account</option>}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Product / Scheme *</label>
            <select
              value={selectedProduct?._id || savingsProductId}
              onChange={(e) => onSavingsProductChange(e.target.value)}
              className={INPUT_CLASS}
              required={filteredProducts.length > 0}
            >
              {filteredProducts.length === 0 ? (
                <option value="">Default {accountType} Scheme</option>
              ) : (
                filteredProducts.map((prod) => (
                  <option key={prod._id} value={prod._id}>
                    {prod.productName} ({prod.productCode}) —{" "}
                    {prod.interestRate}% p.a.
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Account Mode *</label>
            <select
              value={accountMode}
              onChange={(e) => onAccountModeChange(e.target.value)}
              className={INPUT_CLASS}
              required
              disabled={isCorporate || isMinor}
            >
              {!isCorporate && !isMinor && (
                <option value="single">Single</option>
              )}
              {!isCorporate && !isMinor && (
                <option
                  value="joint"
                  disabled={selectedProduct && !selectedProduct.allowJoint}
                >
                  Joint
                </option>
              )}
              {!isCorporate && (
                <option
                  value="minor"
                  disabled={
                    accountType === "current" ||
                    (selectedProduct && !selectedProduct.allowMinor)
                  }
                >
                  Minor
                </option>
              )}
              {isCorporate && (
                <option value="corporate">Corporate / Business</option>
              )}
            </select>
          </div>
        </div>

        {selectedProduct && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-gray-200 bg-slate-50/80 p-3 text-xs">
            <div>
              <p className="text-gray-500">Min Balance</p>
              <p className="font-semibold text-gray-900">
                {formatINR(selectedProduct.minimumBalance)}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Interest Rate</p>
              <p className="font-semibold text-blue-900">
                {selectedProduct.interestRate}% p.a.
              </p>
            </div>
            <div>
              <p className="text-gray-500">Daily WD / TRF</p>
              <p className="font-medium text-gray-800">
                {formatINR(selectedProduct.dailyWithdrawalLimit)} /{" "}
                {formatINR(selectedProduct.dailyTransferLimit)}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Online Portal</p>
              <p
                className={`font-semibold ${
                  selectedProduct.portalEligible
                    ? "text-green-700"
                    : "text-red-700"
                }`}
              >
                {selectedProduct.portalEligible ? "Eligible" : "Restricted"}
              </p>
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
