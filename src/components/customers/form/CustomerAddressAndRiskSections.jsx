import { Briefcase, MapPin } from "lucide-react";
import CustomerSectionCard from "./CustomerSectionCard";
import { INPUT_CLASS, LABEL_CLASS } from "./customerFormUtils";

export default function CustomerAddressAndRiskSections({ form, onChange }) {
  return (
    <>
      {/* 3. Permanent & Current Address */}
      <CustomerSectionCard
        icon={MapPin}
        title="Permanent & Current Address"
        subtitle="Capture registered permanent address and correspondence address if different."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className={LABEL_CLASS}>Address Line 1</label>
            <input
              name="address.line1"
              value={form.address.line1}
              onChange={onChange}
              placeholder="House / Flat no., Building, Street"
              className={INPUT_CLASS}
            />
          </div>

          <div className="md:col-span-2">
            <label className={LABEL_CLASS}>Address Line 2</label>
            <input
              name="address.line2"
              value={form.address.line2}
              onChange={onChange}
              placeholder="Locality, Landmark (optional)"
              className={INPUT_CLASS}
            />
          </div>

          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>City</label>
              <input
                name="address.city"
                value={form.address.city}
                onChange={onChange}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>State</label>
              <input
                name="address.state"
                value={form.address.state}
                onChange={onChange}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>PIN Code</label>
              <input
                name="address.pincode"
                value={form.address.pincode}
                onChange={onChange}
                placeholder="6-digit PIN"
                className={INPUT_CLASS}
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
              />
            </div>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            name="currentAddress.sameAsPermanent"
            checked={form.currentAddress.sameAsPermanent}
            onChange={onChange}
            className="rounded border-gray-300 accent-blue-900"
          />
          Current / correspondence address is same as permanent address
        </label>

        {!form.currentAddress.sameAsPermanent && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-dashed border-gray-200">
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Current Address Line 1 *</label>
              <input
                name="currentAddress.line1"
                value={form.currentAddress.line1}
                onChange={onChange}
                required={!form.currentAddress.sameAsPermanent}
                className={INPUT_CLASS}
              />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Current Address Line 2</label>
              <input
                name="currentAddress.line2"
                value={form.currentAddress.line2}
                onChange={onChange}
                className={INPUT_CLASS}
              />
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={LABEL_CLASS}>Current City *</label>
                <input
                  name="currentAddress.city"
                  value={form.currentAddress.city}
                  onChange={onChange}
                  required={!form.currentAddress.sameAsPermanent}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Current State *</label>
                <input
                  name="currentAddress.state"
                  value={form.currentAddress.state}
                  onChange={onChange}
                  required={!form.currentAddress.sameAsPermanent}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Current PIN Code *</label>
                <input
                  name="currentAddress.pincode"
                  value={form.currentAddress.pincode}
                  onChange={onChange}
                  required={!form.currentAddress.sameAsPermanent}
                  className={INPUT_CLASS}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Residence Type</label>
              <select
                name="currentAddress.residenceType"
                value={form.currentAddress.residenceType}
                onChange={onChange}
                className={INPUT_CLASS}
              >
                <option value="">Select residence type</option>
                <option value="owned">Owned</option>
                <option value="rented">Rented</option>
                <option value="parental">Parental / Family</option>
                <option value="company_provided">Company Provided</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Years at Current Address</label>
              <input
                type="number"
                min={0}
                max={120}
                name="currentAddress.yearsAtCurrentAddress"
                value={form.currentAddress.yearsAtCurrentAddress}
                onChange={onChange}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}
      </CustomerSectionCard>

      {/* 4. Occupation & AML Risk */}
      <CustomerSectionCard
        icon={Briefcase}
        title="Occupation & AML Risk Profile"
        subtitle="Income band, source of funds, and periodic Re-KYC risk categorization."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Occupation</label>
            <input
              name="occupation"
              value={form.occupation}
              onChange={onChange}
              placeholder="e.g. Salaried, Self-employed, Retired"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Annual Income Range</label>
            <select
              name="annualIncomeRange"
              value={form.annualIncomeRange}
              onChange={onChange}
              className={INPUT_CLASS}
            >
              <option value="">Select income range</option>
              <option value="below_1l">Below ₹1 Lakh</option>
              <option value="1l_to_5l">₹1 Lakh – ₹5 Lakh</option>
              <option value="5l_to_10l">₹5 Lakh – ₹10 Lakh</option>
              <option value="10l_to_25l">₹10 Lakh – ₹25 Lakh</option>
              <option value="above_25l">Above ₹25 Lakh</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Source of Funds</label>
            <input
              name="sourceOfFunds"
              value={form.sourceOfFunds}
              onChange={onChange}
              placeholder="e.g. Salary, Business Income, Agriculture"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>AML Risk Category</label>
            <select
              name="riskCategory"
              value={form.riskCategory}
              onChange={onChange}
              className={INPUT_CLASS}
            >
              <option value="low">Low Risk (10-yr Re-KYC)</option>
              <option value="medium">Medium Risk (8-yr Re-KYC)</option>
              <option value="high">High Risk (2-yr Re-KYC)</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="pepFlag"
                checked={form.pepFlag}
                onChange={onChange}
                className="rounded border-gray-300 accent-blue-900"
              />
              Politically Exposed Person (PEP) or related to a PEP
            </label>
          </div>
        </div>
      </CustomerSectionCard>
    </>
  );
}
