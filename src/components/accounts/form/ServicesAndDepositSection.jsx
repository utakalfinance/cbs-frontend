import { Banknote, Settings2 } from "lucide-react";
import SectionCard from "./SectionCard";
import { INPUT_CLASS, LABEL_CLASS } from "./accountFormUtils";

export default function ServicesAndDepositSection({
  accountType,
  accountMode,
  selectedProduct,
  selectedCustomerName,
  accountPurpose,
  onAccountPurposeChange,
  expectedMonthlyTurnover,
  onExpectedMonthlyTurnoverChange,
  services,
  onServiceToggle,
  includeInitialDeposit,
  onIncludeInitialDepositChange,
  initialDeposit,
  onInitialDepositChange,
}) {
  return (
    <>
      {/* 3. Banking Kit & Services + Expected Turnover */}
      <SectionCard
        icon={Settings2}
        title="Banking Services Kit & Account Profile"
        subtitle="Select instruments, digital channels, and expected monthly turnover."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Purpose of Account</label>
              <input
                type="text"
                value={accountPurpose}
                onChange={(e) => onAccountPurposeChange(e.target.value)}
                maxLength={200}
                placeholder={
                  accountType === "current"
                    ? "e.g. Business collections & vendor payments"
                    : "e.g. Salary, household savings, investments"
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Expected Monthly Turnover</label>
              <select
                value={expectedMonthlyTurnover}
                onChange={(e) =>
                  onExpectedMonthlyTurnoverChange(e.target.value)
                }
                className={INPUT_CLASS}
              >
                <option value="">Select turnover band</option>
                <option value="below_1l">Below ₹1 Lakh</option>
                <option value="1l_to_5l">₹1 Lakh – ₹5 Lakhs</option>
                <option value="5l_to_25l">₹5 Lakhs – ₹25 Lakhs</option>
                <option value="above_25l">Above ₹25 Lakhs</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-gray-200 bg-slate-50/70 p-3 text-xs font-medium text-gray-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.chequeBook}
                disabled={accountMode === "minor"}
                onChange={(e) =>
                  onServiceToggle("chequeBook", e.target.checked)
                }
              />
              Cheque Book Facility
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.passbook}
                onChange={(e) => onServiceToggle("passbook", e.target.checked)}
              />
              Physical Passbook
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.eStatement}
                onChange={(e) =>
                  onServiceToggle("eStatement", e.target.checked)
                }
              />
              Monthly E-Statement
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.smsAlerts}
                onChange={(e) => onServiceToggle("smsAlerts", e.target.checked)}
              />
              SMS Alerts
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.emailAlerts}
                onChange={(e) =>
                  onServiceToggle("emailAlerts", e.target.checked)
                }
              />
              Email Alerts
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={
                  accountMode === "minor" ||
                  (selectedProduct && !selectedProduct.portalEligible)
                    ? false
                    : services.portalAccess
                }
                disabled={
                  accountMode === "minor" ||
                  (selectedProduct && !selectedProduct.portalEligible)
                }
                onChange={(e) =>
                  onServiceToggle("portalAccess", e.target.checked)
                }
              />
              NetBanking Portal
            </label>
          </div>
        </div>
      </SectionCard>

      {/* 4. Optional Initial Opening Deposit */}
      <SectionCard
        icon={Banknote}
        title="Initial Opening Pay-in Slip (Optional)"
        subtitle="Generates a pending pay-in slip for the Teller Cash Counter; funds credit to balance once the account is activated and the deposit slip is posted."
      >
        <div className="space-y-4">
          <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeInitialDeposit}
              onChange={(e) => onIncludeInitialDepositChange(e.target.checked)}
              className="rounded border-gray-300 accent-blue-900"
            />
            Generate initial opening pay-in slip (awaiting Teller verification
            after activation)
          </label>

          {includeInitialDeposit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLASS}>Opening Amount (INR) *</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required={includeInitialDeposit}
                  value={initialDeposit.amount}
                  onChange={(e) =>
                    onInitialDepositChange("amount", e.target.value)
                  }
                  placeholder="e.g. 5000"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Payment Mode *</label>
                <select
                  value={initialDeposit.paymentMode}
                  onChange={(e) =>
                    onInitialDepositChange("paymentMode", e.target.value)
                  }
                  className={INPUT_CLASS}
                >
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Depositor Name</label>
                <input
                  type="text"
                  value={initialDeposit.depositorName}
                  onChange={(e) =>
                    onInitialDepositChange("depositorName", e.target.value)
                  }
                  placeholder={selectedCustomerName || "Depositor full name"}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Remarks</label>
                <input
                  type="text"
                  value={initialDeposit.remarks}
                  onChange={(e) =>
                    onInitialDepositChange("remarks", e.target.value)
                  }
                  maxLength={250}
                  className={INPUT_CLASS}
                />
              </div>

              {initialDeposit.paymentMode === "cheque" && (
                <>
                  <div>
                    <label className={LABEL_CLASS}>Cheque Number *</label>
                    <input
                      type="text"
                      required
                      value={initialDeposit.chequeNumber}
                      onChange={(e) =>
                        onInitialDepositChange("chequeNumber", e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Issuing Bank Name *</label>
                    <input
                      type="text"
                      required
                      value={initialDeposit.bankName}
                      onChange={(e) =>
                        onInitialDepositChange("bankName", e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Cheque Date</label>
                    <input
                      type="date"
                      value={initialDeposit.chequeDate}
                      onChange={(e) =>
                        onInitialDepositChange("chequeDate", e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </SectionCard>
    </>
  );
}
