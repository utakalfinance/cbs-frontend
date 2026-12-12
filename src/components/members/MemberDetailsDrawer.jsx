import { Link } from "react-router-dom";
import { ExternalLink, RefreshCw } from "lucide-react";
import SideDrawer from "../common/SideDrawer";
import {
  formatBoolean,
  formatCurrency,
  formatDate,
  isSafeUrl,
  KNOWN_MEMBER_KEYS,
  KYC_BADGES,
  renderMemberAddress,
  resolveDocUrl,
} from "./membersUtils";

function InfoField({ label, value }) {
  const display =
    value === 0 ? "0" : value === false ? "No" : value ? String(value) : "—";
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 text-sm text-gray-900 wrap-break-word">{display}</p>
    </div>
  );
}

export default function MemberDetailsDrawer({
  member,
  loadingDetail,
  canSync,
  syncingMemberId,
  onSyncSingle,
  onClose,
}) {
  const extraEntries = Object.entries(member).filter(
    ([key, val]) =>
      !KNOWN_MEMBER_KEYS.has(key) &&
      val !== undefined &&
      val !== null &&
      val !== ""
  );

  return (
    <SideDrawer
      title={member.name || "Website Member"}
      subtitle={`${member.memberId || ""}${
        member.applicationRefId ? ` • App: ${member.applicationRefId}` : ""
      }`}
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                CBS Sync Status
              </p>
              {member.cbsCustomer ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-emerald-700">
                    Synced as {member.cbsCustomer.customerCode}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                      KYC_BADGES[member.cbsCustomer.kycStatus] ||
                      KYC_BADGES.pending
                    }`}
                  >
                    KYC: {member.cbsCustomer.kycStatus}
                  </span>
                  {member.cbsCustomer.homeBranch?.branchName && (
                    <span className="text-xs text-slate-500">
                      Branch: {member.cbsCustomer.homeBranch.branchCode} -{" "}
                      {member.cbsCustomer.homeBranch.branchName}
                    </span>
                  )}
                </div>
              ) : (
                <div className="mt-1">
                  <p className="text-sm font-medium text-amber-700">
                    {member.eligibleForSync
                      ? "Not yet synced to CBS"
                      : "Not eligible for sync (requires active status & ₹200+ payment)"}
                  </p>
                  {member.syncErrorReason && (
                    <p className="mt-1 text-xs text-red-600">
                      Last sync error: {member.syncErrorReason}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {member.cbsCustomer && (
                <Link
                  to="/dashboard/customers"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
                >
                  Open Customers
                  <ExternalLink size={12} />
                </Link>
              )}

              {canSync && !member.cbsCustomer && member.eligibleForSync && (
                <button
                  type="button"
                  disabled={syncingMemberId === String(member._id)}
                  onClick={() => onSyncSingle(member)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <RefreshCw
                    size={12}
                    className={
                      syncingMemberId === String(member._id)
                        ? "animate-spin"
                        : ""
                    }
                  />
                  Sync to CBS
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              Website Record, Membership &amp; Share Capital
            </h3>
            {loadingDetail && (
              <span className="text-xs text-slate-400">Refreshing...</span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <InfoField label="Member ID" value={member.memberId} />
            <InfoField label="Application Ref ID" value={member.applicationRefId} />
            <InfoField label="Application Object ID" value={member.applicationId} />
            <InfoField label="Website User ID" value={member.userId} />
            <InfoField label="Website Status" value={member.status} />
            <InfoField label="Website Role" value={member.role} />
            <InfoField
              label="Website Branch"
              value={member.branch || member.membershipDetails?.branch}
            />
            <InfoField
              label="Introducer"
              value={member.introducer || member.membershipDetails?.introducer}
            />
            <InfoField
              label="Employee ID"
              value={member.empId || member.membershipDetails?.empId}
            />
            <InfoField
              label="Membership Type"
              value={
                member.membershipType || member.membershipDetails?.membershipType
              }
            />
            <InfoField
              label="Membership Fee"
              value={formatCurrency(
                member.membershipAmount ??
                  member.membershipDetails?.membershipAmount
              )}
            />
            <InfoField
              label="Preferred Communication"
              value={member.membershipDetails?.preferredCommunication}
            />
            <InfoField label="Number of Shares" value={member.numberOfShares} />
            <InfoField
              label="Share Value"
              value={formatCurrency(member.shareValue)}
            />
            <InfoField
              label="Processing Fee"
              value={formatCurrency(member.processingFee)}
            />
            <InfoField
              label="Total Contribution"
              value={formatCurrency(member.totalContribution)}
            />
            <InfoField
              label="Joining Date"
              value={formatDate(member.joiningDate)}
            />
            <InfoField
              label="Credentials Email"
              value={member.credentialsEmailStatus}
            />
            <InfoField label="Created At" value={formatDate(member.createdAt)} />
            <InfoField label="Updated At" value={formatDate(member.updatedAt)} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">Payment Details</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <InfoField
              label="Payment Method"
              value={member.paymentDetails?.method}
            />
            <InfoField
              label="Paid Amount"
              value={formatCurrency(member.paidAmount)}
            />
            <InfoField
              label="UTR / Reference"
              value={member.paymentDetails?.utrNumber}
            />
            <InfoField
              label="Paid At"
              value={formatDate(member.paymentDetails?.paidAt)}
            />
            <InfoField
              label="Receipt URL"
              value={member.paymentDetails?.receiptUrl}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">
            Personal &amp; Contact Details
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <InfoField label="Title" value={member.personalDetails?.title} />
            <InfoField
              label="First Name"
              value={member.personalDetails?.firstName}
            />
            <InfoField
              label="Middle Name"
              value={member.personalDetails?.middleName}
            />
            <InfoField
              label="Last Name"
              value={member.personalDetails?.lastName}
            />
            <InfoField
              label="Relationship Prefix"
              value={member.personalDetails?.relationshipPrefix}
            />
            <InfoField
              label="Father / Legal Name"
              value={member.personalDetails?.fatherLegalName}
            />
            <InfoField
              label="Date of Birth"
              value={member.personalDetails?.dob}
            />
            <InfoField label="Age" value={member.personalDetails?.age} />
            <InfoField label="Gender" value={member.personalDetails?.gender} />
            <InfoField
              label="Marital Status"
              value={member.personalDetails?.maritalStatus}
            />
            <InfoField
              label="Education"
              value={member.personalDetails?.education}
            />
            <InfoField
              label="Religion"
              value={member.personalDetails?.religion}
            />
            <InfoField
              label="Category"
              value={member.personalDetails?.category}
            />
            <InfoField
              label="Occupation"
              value={member.personalDetails?.occupation}
            />
            <InfoField label="PAN" value={member.personalDetails?.pan} />
            <InfoField
              label="Primary Mobile"
              value={member.mobile || member.contactDetails?.mobile}
            />
            <InfoField
              label="Alt Mobile"
              value={member.contactDetails?.altMobile}
            />
            <InfoField
              label="Email"
              value={member.email || member.contactDetails?.email}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                Residential Address
              </p>
              <InfoField
                label="Address Line 1"
                value={member.addressDetails?.address1}
              />
              <InfoField
                label="Address Line 2"
                value={member.addressDetails?.address2}
              />
              <div className="grid grid-cols-2 gap-2">
                <InfoField
                  label="Village / Town"
                  value={member.addressDetails?.villageTown}
                />
                <InfoField
                  label="District"
                  value={member.addressDetails?.district}
                />
                <InfoField label="State" value={member.addressDetails?.state} />
                <InfoField
                  label="Pincode"
                  value={member.addressDetails?.pincode}
                />
                <InfoField
                  label="Country"
                  value={member.addressDetails?.country}
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                Communication Address (
                {member.addressDetails?.sameAsResidential !== false
                  ? "Same as Residential"
                  : "Different"}
                )
              </p>
              {member.addressDetails?.sameAsResidential !== false ? (
                <InfoField
                  label="Address"
                  value={renderMemberAddress(member.addressDetails, false)}
                />
              ) : (
                <>
                  <InfoField
                    label="Address Line 1"
                    value={member.addressDetails?.commAddress1}
                  />
                  <InfoField
                    label="Address Line 2"
                    value={member.addressDetails?.commAddress2}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <InfoField
                      label="Village / Town"
                      value={member.addressDetails?.commVillageTown}
                    />
                    <InfoField
                      label="District"
                      value={member.addressDetails?.commDistrict}
                    />
                    <InfoField
                      label="State"
                      value={member.addressDetails?.commState}
                    />
                    <InfoField
                      label="Pincode"
                      value={member.addressDetails?.commPincode}
                    />
                    <InfoField
                      label="Country"
                      value={member.addressDetails?.commCountry}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">
            Nominee &amp; Guardian Details
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <InfoField
              label="Nominee Name"
              value={member.nomineeDetails?.fullName}
            />
            <InfoField
              label="Relationship"
              value={member.nomineeDetails?.relationship}
            />
            <InfoField label="Nominee DOB" value={member.nomineeDetails?.dob} />
            <InfoField
              label="Nominee Mobile"
              value={member.nomineeDetails?.mobile}
            />
            <InfoField
              label="Same Address as Applicant"
              value={formatBoolean(member.nomineeDetails?.sameAsApplicant)}
            />
            <InfoField
              label="Is Minor"
              value={formatBoolean(member.nomineeDetails?.isMinor)}
            />
            <InfoField
              label="Guardian Name"
              value={member.nomineeDetails?.guardianName}
            />
            <InfoField
              label="Guardian Relationship"
              value={member.nomineeDetails?.guardianRelationship}
            />
            <div className="col-span-2 sm:col-span-3">
              <InfoField
                label="Nominee Address"
                value={member.nomineeDetails?.address}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">
            KYC &amp; Uploaded Documents
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <InfoField
              label="ID Proof Type"
              value={member.documentDetails?.idProofType}
            />
            <InfoField
              label="ID Proof Number"
              value={member.documentDetails?.idProofNumber}
            />
            <InfoField
              label="Address Proof Type"
              value={member.documentDetails?.addressProofType}
            />
            <InfoField
              label="Address Proof Number"
              value={member.documentDetails?.addressProofNumber}
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-600">
              Document Files &amp; Links
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                ["ID Proof", member.documentDetails?.idProofUrl],
                ["Address Proof", member.documentDetails?.addressProofUrl],
                ["Photo", member.documentDetails?.photoUrl],
                ["Signature", member.documentDetails?.signatureUrl],
                [
                  "Payment Receipt",
                  member.paymentDetails?.receiptUrl ||
                    member.documentDetails?.paymentReceiptUrl,
                ],
              ]
                .filter(([, url]) => Boolean(url && String(url).trim()))
                .map(([label, url]) =>
                  isSafeUrl(url) ? (
                    <a
                      key={label}
                      href={resolveDocUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50"
                    >
                      {label}
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span
                      key={label}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                    >
                      {label}: {String(url)}
                    </span>
                  )
                )}
            </div>

            {Array.isArray(member.documentDetails?.additionalDocuments) &&
              member.documentDetails.additionalDocuments.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-medium text-slate-500">
                    Additional Documents
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {member.documentDetails.additionalDocuments.map(
                      (doc, idx) => {
                        const label =
                          doc.documentName ||
                          doc.documentType ||
                          `Document ${idx + 1}`;
                        return isSafeUrl(doc.documentUrl) ? (
                          <a
                            key={doc._id || idx}
                            href={resolveDocUrl(doc.documentUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50"
                          >
                            {label}
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span
                            key={doc._id || idx}
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                          >
                            {label}
                          </span>
                        );
                      }
                    )}
                  </div>
                </div>
              )}
          </div>
        </div>

        {member.applicationDetails && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Application Approval, Witnesses &amp; Declaration
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <InfoField
                label="Application Status"
                value={member.applicationDetails.status}
              />
              <InfoField
                label="Approval Status"
                value={member.applicationDetails.approvalStatus}
              />
              <InfoField
                label="Submitted At"
                value={formatDate(member.applicationDetails.submittedAt)}
              />
              <InfoField
                label="Reviewed At"
                value={formatDate(member.applicationDetails.reviewedAt)}
              />
              <InfoField
                label="Receipt File Name"
                value={member.applicationDetails.paymentDetails?.receiptFileName}
              />
              <InfoField
                label="Signature Name"
                value={
                  member.applicationDetails.declarationDetails?.signatureName
                }
              />
              <InfoField
                label="Declaration Date"
                value={
                  member.applicationDetails.declarationDetails?.declarationDate
                }
              />
              <InfoField
                label="Witness 1 Name"
                value={member.applicationDetails.witnessDetails?.witness1Name}
              />
              <InfoField
                label="Witness 1 Mobile"
                value={member.applicationDetails.witnessDetails?.witness1Mobile}
              />
              <InfoField
                label="Witness 1 Occupation"
                value={
                  member.applicationDetails.witnessDetails?.witness1Occupation
                }
              />
              <InfoField
                label="Witness 1 Address"
                value={member.applicationDetails.witnessDetails?.witness1Address}
              />
              {member.applicationDetails.witnessDetails?.witness2Name && (
                <>
                  <InfoField
                    label="Witness 2 Name"
                    value={member.applicationDetails.witnessDetails.witness2Name}
                  />
                  <InfoField
                    label="Witness 2 Mobile"
                    value={
                      member.applicationDetails.witnessDetails.witness2Mobile
                    }
                  />
                </>
              )}
            </div>
          </div>
        )}

        {extraEntries.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Additional Website Fields
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {extraEntries.map(([key, val]) => (
                <InfoField
                  key={key}
                  label={key}
                  value={typeof val === "object" ? JSON.stringify(val) : String(val)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </SideDrawer>
  );
}
