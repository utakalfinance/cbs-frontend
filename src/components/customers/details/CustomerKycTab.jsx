import { ExternalLink, Eye, Trash2, Upload, X } from "lucide-react";
import { DOC_LABELS } from "./customerDetailsUtils";

export default function CustomerKycTab({
  details,
  canUpdateCustomer,
  canVerifyKyc,
  docUpload,
  setDocUpload,
  fileInputRef,
  docUploading,
  docLoadingId,
  previewDoc,
  docReviewReason,
  setDocReviewReason,
  kycMode,
  setKycMode,
  kycOvdRef = "",
  setKycOvdRef,
  kycReason,
  setKycReason,
  kycSaving,
  onFileSelect,
  onUploadDocument,
  onViewDocument,
  onClosePreview,
  onReviewDocument,
  onDeleteDocument,
  onKycUpdate,
}) {
  const docs = details.kycDocuments || [];
  const hasIdentityDoc = docs.some(
    (d) => d.docCategory === "identity" && d.reviewStatus !== "rejected"
  );
  const hasOvdIdentifier =
    Boolean(details.hasAadhaar || details.aadhaarMasked?.trim()) ||
    Boolean(details.hasPan || details.panMasked?.trim()) ||
    Boolean(
      details.hasKycDocument ||
        (details.kycDocumentType && details.kycDocumentMasked?.trim())
    ) ||
    docs.some(
      (d) =>
        d.docCategory === "identity" &&
        d.reviewStatus !== "rejected" &&
        Boolean(d.maskedNumber?.trim())
    );
  const hasInlineOvdRef = String(kycOvdRef || "").trim().length >= 4;
  const needsAddressDoc = details.ovdCoversCurrentAddress === false;
  const hasAddressDoc =
    !needsAddressDoc ||
    docs.some((d) => d.docCategory === "address" && d.reviewStatus !== "rejected");
  const hasPhotoDoc = docs.some(
    (d) =>
      (d.docCategory === "photo" || d.docType === "photo") &&
      d.reviewStatus !== "rejected"
  );
  const hasSignatureDoc = docs.some(
    (d) =>
      (d.docCategory === "signature" || d.docType === "signature") &&
      d.reviewStatus !== "rejected"
  );
  const kycReadyToVerify =
    hasIdentityDoc && (hasOvdIdentifier || hasInlineOvdRef) && hasAddressDoc;

  return (
    <div className="space-y-4">
      {details.kycRejectionReason && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
          <strong>KYC Rejection Reason:</strong> {details.kycRejectionReason}
        </div>
      )}

      {/* KYC Readiness Checklist */}
      <div className="rounded-xl border border-gray-200 bg-white p-3.5">
        <p className="text-xs font-semibold text-gray-800 mb-2">
          KYC Verification Readiness Checklist
        </p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              hasIdentityDoc
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-700"
            }`}
          >
            Identity / OVD Proof: {hasIdentityDoc ? "Uploaded ✓" : "Required ✗"}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              hasOvdIdentifier
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-700"
            }`}
          >
            OVD / ID Reference: {hasOvdIdentifier ? "On File ✓" : "Required ✗"}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              hasAddressDoc
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-700"
            }`}
          >
            Current Address Proof:{" "}
            {!needsAddressDoc
              ? "Covered by OVD ✓"
              : hasAddressDoc
                ? "Uploaded ✓"
                : "Required ✗"}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              hasPhotoDoc
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            Photo: {hasPhotoDoc ? "Uploaded ✓" : "Required for Accounts"}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              hasSignatureDoc
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            Signature: {hasSignatureDoc ? "Uploaded ✓" : "Required for Accounts"}
          </span>
        </div>
      </div>

      {canUpdateCustomer && (
        <form
          onSubmit={onUploadDocument}
          className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3"
        >
          <h4 className="text-sm font-semibold text-gray-900">
            Upload Encrypted KYC Proof (JPEG, PNG, WebP, PDF — max 2 MB)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={docUpload.docCategory}
              onChange={(e) => {
                const nextCat = e.target.value;
                setDocUpload((p) => {
                  let nextType = p.docType;
                  if (nextCat === "photo") nextType = "photo";
                  else if (nextCat === "signature") nextType = "signature";
                  else if (p.docType === "photo" || p.docType === "signature") {
                    nextType = nextCat === "address" ? "utility_bill" : "aadhaar";
                  }
                  return { ...p, docCategory: nextCat, docType: nextType };
                });
              }}
              className="rounded-lg border bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="identity">Identity Proof</option>
              <option value="address">Address Proof</option>
              <option value="photo">Customer Photo</option>
              <option value="signature">Signature Specimen</option>
              <option value="income">Income Proof</option>
            </select>
            <select
              value={docUpload.docType}
              onChange={(e) => {
                const nextType = e.target.value;
                setDocUpload((p) => ({
                  ...p,
                  docType: nextType,
                  docCategory:
                    nextType === "photo"
                      ? "photo"
                      : nextType === "signature"
                        ? "signature"
                        : p.docCategory === "photo" || p.docCategory === "signature"
                          ? "identity"
                          : p.docCategory,
                }));
              }}
              className="rounded-lg border bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="aadhaar">Aadhaar</option>
              <option value="pan">PAN Card (Tax ID)</option>
              <option value="passport">Passport</option>
              <option value="voter_id">Voter ID</option>
              <option value="driving_license">Driving License</option>
              <option value="nrega_job_card">NREGA Job Card</option>
              <option value="npr_letter">NPR Letter</option>
              <option value="utility_bill">Utility Bill</option>
              <option value="bank_statement">Bank Statement</option>
              <option value="rent_agreement">Rent Agreement</option>
              <option value="photo">Photo</option>
              <option value="signature">Signature</option>
            </select>
            <input
              value={docUpload.maskedNumber}
              required={docUpload.docCategory === "identity" && !hasOvdIdentifier}
              onChange={(e) =>
                setDocUpload((p) => ({ ...p, maskedNumber: e.target.value }))
              }
              placeholder={
                docUpload.docCategory === "identity" && !hasOvdIdentifier
                  ? "ID / OVD number * (required)"
                  : "Masked ref (e.g. XXXX-1234)"
              }
              className="rounded-lg border bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={onFileSelect}
              className="text-xs flex-1"
            />
            <button
              type="submit"
              disabled={docUploading || !docUpload.contentBase64}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-40"
            >
              <Upload size={14} />
              {docUploading ? "Uploading..." : "Upload Document"}
            </button>
          </div>
        </form>
      )}

      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">
          Stored KYC Documents ({docs.length})
        </h4>
        {!docs.length ? (
          <p className="text-xs text-gray-500 border rounded-lg p-3">
            No encrypted documents uploaded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {docs.map((doc) => (
              <div
                key={doc._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 capitalize">
                      {doc.docCategory} • {doc.docType?.replace("_", " ")}
                      {doc.maskedNumber ? ` (${doc.maskedNumber})` : ""}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                        doc.reviewStatus === "verified"
                          ? "bg-green-100 text-green-700"
                          : doc.reviewStatus === "rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {doc.reviewStatus || "pending"}
                    </span>
                  </div>
                  <p className="text-gray-500">
                    {doc.fileName}
                    {doc.uploadedBy?.name
                      ? ` • Uploaded by ${doc.uploadedBy.name}`
                      : ""}
                  </p>
                  {doc.rejectionReason && (
                    <p className="text-red-600 mt-0.5">
                      Rejected: {doc.rejectionReason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={docLoadingId === doc._id}
                    onClick={() => onViewDocument(doc)}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                  >
                    <Eye size={12} />
                    {docLoadingId === doc._id ? "Loading..." : "Preview"}
                  </button>
                  {canUpdateCustomer && (
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc._id)}
                      className="rounded border p-1 text-red-600 hover:bg-red-50"
                      title="Delete document"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inline Side-by-Side Document Previewer for Checker Verification */}
      {previewDoc && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
            <div>
              <h4 className="text-sm font-semibold text-gray-900 capitalize">
                Document Preview: {previewDoc.doc.docCategory} —{" "}
                {previewDoc.doc.docType?.replace("_", " ")}
              </h4>
              <p className="text-xs text-gray-500">
                {previewDoc.doc.fileName} • Status:{" "}
                {previewDoc.doc.reviewStatus || "pending"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={previewDoc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border bg-white px-2.5 py-1 text-xs text-blue-700 hover:bg-blue-50"
              >
                <ExternalLink size={12} />
                Open Tab
              </a>
              <button
                type="button"
                onClick={onClosePreview}
                className="rounded border bg-white p-1 text-gray-600 hover:bg-gray-100"
                title="Close preview"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-lg border bg-white p-2 flex items-center justify-center min-h-64 max-h-96 overflow-auto">
              {previewDoc.mimeType === "application/pdf" ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.doc.fileName || "KYC Document"}
                  className="w-full h-80 rounded"
                />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.doc.fileName || "KYC Document"}
                  className="max-h-88 object-contain rounded"
                />
              )}
            </div>

            <div className="rounded-lg border bg-white p-3 space-y-2 text-xs">
              <p className="font-semibold text-gray-900 border-b pb-1">
                Compare With Customer CIF
              </p>
              <p>
                <span className="text-gray-500">Name:</span>{" "}
                <strong>{details.fullName}</strong>
              </p>
              <p>
                <span className="text-gray-500">Father/Spouse:</span>{" "}
                {details.fatherOrSpouseName || "-"}
              </p>
              <p>
                <span className="text-gray-500">DOB:</span>{" "}
                {details.dateOfBirth?.slice(0, 10)}
              </p>
              <p>
                <span className="text-gray-500">Primary OVD:</span>{" "}
                {DOC_LABELS[details.kycDocumentType] ||
                  details.kycDocumentType ||
                  "-"}{" "}
                ({details.kycDocumentMasked || "-"})
              </p>
              <p>
                <span className="text-gray-500">PAN / Tax ID:</span>{" "}
                {details.taxIdType === "form_60"
                  ? "Form 60"
                  : details.panMasked || "-"}
              </p>
              <p>
                <span className="text-gray-500">Permanent Address:</span>{" "}
                {[
                  details.address?.line1,
                  details.address?.city,
                  details.address?.state,
                  details.address?.pincode,
                ]
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>

              {canVerifyKyc && (
                <div className="pt-2 border-t space-y-2">
                  <input
                    value={docReviewReason}
                    onChange={(e) => setDocReviewReason(e.target.value)}
                    placeholder="Rejection reason (if rejecting)..."
                    className="w-full rounded border px-2 py-1 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={
                        kycSaving || previewDoc.doc.reviewStatus === "verified"
                      }
                      onClick={() =>
                        onReviewDocument(previewDoc.doc._id, "verified")
                      }
                      className="flex-1 rounded bg-green-700 px-2 py-1.5 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-40"
                    >
                      Approve Doc
                    </button>
                    <button
                      type="button"
                      disabled={kycSaving}
                      onClick={() =>
                        onReviewDocument(previewDoc.doc._id, "rejected")
                      }
                      className="flex-1 rounded bg-red-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-40"
                    >
                      Reject Doc
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {canVerifyKyc && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">
                KYC Verification Review (Maker-Checker Enforced)
              </h4>
              <p className="text-xs text-gray-500">
                Mandatory rejection reason required when rejecting KYC.
              </p>
            </div>
            <select
              value={kycMode}
              onChange={(e) => setKycMode(e.target.value)}
              className="rounded-lg border bg-white px-2.5 py-1 text-xs"
            >
              <option value="in_person">In-Person OVD</option>
              <option value="e_kyc">Aadhaar e-KYC</option>
              <option value="video_kyc">Video KYC</option>
              <option value="ckyc">CKYC Registry</option>
            </select>
          </div>

          {hasIdentityDoc && !hasOvdIdentifier && setKycOvdRef && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-1.5">
              <label className="block text-xs font-medium text-amber-950">
                Enter OVD / ID Number to complete verification (will be stored masked) *
              </label>
              <input
                value={kycOvdRef}
                onChange={(e) => setKycOvdRef(e.target.value)}
                placeholder="e.g. Aadhaar last 4 or full number, PAN, Voter ID..."
                className="w-full rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>
          )}

          {!kycReadyToVerify && !(hasIdentityDoc && !hasOvdIdentifier && hasAddressDoc) && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Complete required KYC items before verification:{" "}
              {[
                !hasIdentityDoc ? "Identity/OVD Proof upload" : "",
                !hasOvdIdentifier && !hasInlineOvdRef
                  ? "OVD/ID Reference"
                  : "",
                !hasAddressDoc ? "Current Address Proof upload" : "",
              ]
                .filter(Boolean)
                .join("; ")}
              .
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              value={kycReason}
              onChange={(e) => setKycReason(e.target.value)}
              placeholder="Rejection reason (min 5 chars required to reject)..."
              className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={
                kycSaving || details.kycStatus === "verified" || !kycReadyToVerify
              }
              onClick={() => onKycUpdate("verified")}
              className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-40"
            >
              Verify KYC
            </button>
            <button
              type="button"
              disabled={kycSaving || details.kycStatus === "rejected"}
              onClick={() => onKycUpdate("rejected")}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-40"
            >
              Reject KYC
            </button>
            {details.kycStatus !== "pending" && (
              <button
                type="button"
                disabled={kycSaving}
                onClick={() => onKycUpdate("pending")}
                className="rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40"
              >
                Reset Pending
              </button>
            )}
          </div>
        </div>
      )}

      {details.kycHistory?.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2">
            KYC Review History
          </h4>
          <div className="space-y-1.5">
            {details.kycHistory.map((item, idx) => (
              <div
                key={idx}
                className="rounded border px-3 py-2 text-xs flex justify-between text-gray-700"
              >
                <span>
                  <strong className="capitalize">{item.status}</strong>
                  {item.reason ? ` — ${item.reason}` : ""}
                  {item.reviewedBy?.name ? ` (${item.reviewedBy.name})` : ""}
                </span>
                <span className="text-gray-400">
                  {item.reviewedAt
                    ? new Date(item.reviewedAt).toLocaleString("en-IN")
                    : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
