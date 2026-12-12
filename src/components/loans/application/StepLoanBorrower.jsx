import { Plus, Search, Trash2, UserCheck } from "lucide-react";
import { SectionCard } from "./LoanFormShared";
import { INPUT_CLASS, LABEL_CLASS } from "./loanApplicationUtils";

export default function StepLoanBorrower({
  form,
  loanType,
  frequencyOptions,
  onChange,
  leadCustomerObj,
  customerSearch,
  onCustomerSearchChange,
  loadingCustomers,
  customers,
  onSelectCustomer,
  onClearCustomer,
  loadingPrefill,
  prefillData,
  uniqueGroupMemberIds,
  groupSearch,
  onGroupSearchChange,
  loadingGroupCandidates,
  groupCandidates,
  groupMemberObjects,
  onAddGroupMember,
  onRemoveGroupMember,
}) {
  const availableCoMembers = groupCandidates.filter(
    (c) => !uniqueGroupMemberIds.includes(c._id)
  );

  return (
    <SectionCard
      icon={UserCheck}
      title="Loan Type, Frequency & Borrower"
      subtitle="Choose Personal (Monthly), Group (Daily / Weekly / 15 Days), or Business (Daily / Weekly / 15 Days)."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Loan Type *</label>
            <select
              name="loanType"
              value={form.loanType}
              onChange={onChange}
              required
              className={INPUT_CLASS}
            >
              <option value="personal">Personal Loan (Monthly)</option>
              <option value="group">
                Group Loan (Daily / Weekly / 15 Days • Min 3 Members)
              </option>
              <option value="business">
                Business Loan (Daily / Weekly / 15 Days)
              </option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Repayment Frequency *</label>
            <select
              name="repaymentFrequency"
              value={form.repaymentFrequency}
              onChange={onChange}
              disabled={frequencyOptions.length === 1}
              required
              className={`${INPUT_CLASS} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600`}
            >
              {frequencyOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {frequencyOptions.length === 1 && (
              <p className="mt-1 text-[11px] text-slate-500">
                Personal loans use fixed monthly EMIs.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className={LABEL_CLASS}>
            {loanType === "group"
              ? "Group Leader / Primary Borrower (Member #1) *"
              : "Applicant Customer *"}
          </label>

          {form.customerId && leadCustomerObj ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {leadCustomerObj.fullName}{" "}
                  <span className="font-mono text-xs font-medium text-blue-900">
                    ({leadCustomerObj.customerCode})
                  </span>
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {leadCustomerObj.phone || "No phone"}
                  {leadCustomerObj.kycStatus
                    ? ` • KYC: ${leadCustomerObj.kycStatus}`
                    : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={onClearCustomer}
                className="shrink-0 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50 transition-colors"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => onCustomerSearchChange(e.target.value)}
                  placeholder="Search active customer by name, CIF code, or phone..."
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>

              <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                {loadingCustomers ? (
                  <p className="p-3 text-xs text-slate-500">
                    Searching active customers...
                  </p>
                ) : customers.length === 0 ? (
                  <p className="p-3 text-xs text-slate-500">
                    No active customers matched your search.
                  </p>
                ) : (
                  customers.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => onSelectCustomer(c)}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs hover:bg-blue-50/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">
                          {c.fullName}{" "}
                          <span className="font-mono text-blue-900">
                            ({c.customerCode})
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {c.phone || "No phone"}
                          {c.membershipId ? ` • ${c.membershipId}` : ""}
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${
                            c.kycStatus === "verified"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          KYC: {c.kycStatus || "pending"}
                        </span>
                        <span className="text-[11px] font-medium text-blue-800">
                          Select
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {form.customerId && (
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs space-y-2">
              {loadingPrefill ? (
                <p className="text-slate-500">
                  Fetching customer &amp; website application details...
                </p>
              ) : prefillData ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700">
                      Fetched Applicant &amp; Application Profile
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                          prefillData.customer?.kycStatus === "verified"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        KYC: {prefillData.customer?.kycStatus}
                      </span>
                      {prefillData.application?.applicationId && (
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] text-blue-900">
                          App: {prefillData.application.applicationId}
                        </span>
                      )}
                      {prefillData.customer?.membershipId && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] text-indigo-700">
                          {prefillData.customer.membershipId}
                        </span>
                      )}
                    </div>
                  </div>

                  {prefillData.customer?.kycStatus !== "verified" && (
                    <p className="text-[11px] font-medium text-amber-800">
                      Note: Customer KYC must be verified before applying for a loan.
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px] text-slate-600">
                    <div>
                      <span className="text-slate-400">Branch: </span>
                      <span className="font-medium text-gray-900">
                        {prefillData.application?.branch ||
                          (prefillData.customer?.homeBranch?.branchName
                            ? `${prefillData.customer.homeBranch.branchCode} - ${prefillData.customer.homeBranch.branchName}`
                            : "—")}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Occupation: </span>
                      <span className="font-medium text-gray-900">
                        {prefillData.application?.occupation ||
                          prefillData.customer?.occupation ||
                          "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">PAN / ID: </span>
                      <span className="font-mono font-medium text-gray-900">
                        {prefillData.application?.pan ||
                          prefillData.customer?.panMasked ||
                          prefillData.application?.documentDetails
                            ?.idProofNumber ||
                          prefillData.customer?.kycDocumentMasked ||
                          "—"}
                      </span>
                    </div>
                    {prefillData.application?.introducer && (
                      <div>
                        <span className="text-slate-400">Introducer: </span>
                        <span className="font-medium text-gray-900">
                          {prefillData.application.introducer}
                          {prefillData.application.empId
                            ? ` (${prefillData.application.empId})`
                            : ""}
                        </span>
                      </div>
                    )}
                    {prefillData.application?.nominee && (
                      <div>
                        <span className="text-slate-400">Nominee: </span>
                        <span className="font-medium text-gray-900">
                          {prefillData.application.nominee.fullName} (
                          {prefillData.application.nominee.relationship ||
                            "Nominee"}
                          )
                        </span>
                      </div>
                    )}
                    {prefillData.application?.witness1 && (
                      <div>
                        <span className="text-slate-400">Witness: </span>
                        <span className="font-medium text-gray-900">
                          {prefillData.application.witness1.fullName} (
                          {prefillData.application.witness1.mobile || "—"})
                        </span>
                      </div>
                    )}
                    {prefillData.application?.addressText && (
                      <div className="sm:col-span-2 lg:col-span-3">
                        <span className="text-slate-400">Address: </span>
                        <span className="font-medium text-gray-900">
                          {prefillData.application.addressText}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>

        {loanType === "group" && (
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                  Group Members (Minimum 3 Existing CBS Members Required)
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Select at least 2 co-members in addition to the Group Leader. All members must be active with verified KYC.
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  uniqueGroupMemberIds.length >= 3
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {uniqueGroupMemberIds.length} / 3 Selected
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Group / SHG Name</label>
                <input
                  type="text"
                  name="groupName"
                  value={form.groupName}
                  onChange={onChange}
                  maxLength={120}
                  placeholder="e.g. Maa Tarini Women SHG"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  Search Existing CBS Customers to Add
                </label>
                <input
                  type="text"
                  value={groupSearch}
                  onChange={(e) => onGroupSearchChange(e.target.value)}
                  placeholder="Search co-member by name, code, or phone..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Selected Members ({uniqueGroupMemberIds.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {leadCustomerObj ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900">
                    1. {leadCustomerObj.fullName} ({leadCustomerObj.customerCode})
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px]">
                      Lead
                    </span>
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">
                    Select a Group Leader above first.
                  </span>
                )}

                {groupMemberObjects.map((m, idx) => (
                  <span
                    key={m._id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-800"
                  >
                    {idx + 2}. {m.fullName} ({m.customerCode})
                    <button
                      type="button"
                      onClick={() => onRemoveGroupMember(m._id)}
                      className="text-red-500 hover:text-red-700"
                      title="Remove co-member"
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
              {loadingGroupCandidates ? (
                <p className="p-3 text-xs text-slate-500">
                  Searching active customers...
                </p>
              ) : (
                availableCoMembers.map((c) => (
                  <div
                    key={c._id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {c.fullName}{" "}
                        <span className="font-mono text-slate-500">
                          ({c.customerCode})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {c.phone} • KYC: {c.kycStatus} • Membership:{" "}
                        {c.membershipStatus}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddGroupMember(c)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100"
                    >
                      <Plus size={12} /> Add
                    </button>
                  </div>
                ))
              )}
              {!loadingGroupCandidates && availableCoMembers.length === 0 && (
                <p className="p-3 text-xs text-slate-500">
                  No additional active customers match this search.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
