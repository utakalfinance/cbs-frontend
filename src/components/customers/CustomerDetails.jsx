import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Landmark,
  Mail,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import api from "../../lib/api";
import usePermission from "../../hooks/usePermission";

const formatINR = (paise = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((Number(paise) || 0) / 100);

const TABS = [
  { id: "profile", label: "Profile & Governance", icon: UserCheck },
  { id: "portfolio", label: "Accounts & Products", icon: Landmark },
  { id: "kyc", label: "KYC & Documents", icon: FileText },
  { id: "portal", label: "NetBanking Portal", icon: ShieldCheck },
];

export default function CustomerDetails({ customer, branches = [], onUpdated, onClose }) {
  const { can } = usePermission();
  const canManagePortal = can("customers.portal_manage");
  const canUnmaskPii = can("customers.unmask_pii");
  const canVerifyKyc = can("customers.kyc_verify");
  const canApprove = can("customers.approve");
  const canManageLifecycle = can("customers.lifecycle_manage");
  const canUpdateCustomer = can("customers.update");

  const [activeTab, setActiveTab] = useState("profile");
  const [details, setDetails] = useState(customer);
  const [portfolio, setPortfolio] = useState({
    accounts: [],
    fixedDeposits: [],
    recurringDeposits: [],
    loans: [],
  });
  const [loading360, setLoading360] = useState(false);

  const [portalEmail, setPortalEmail] = useState(customer?.email || "");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [portalDeliveryInfo, setPortalDeliveryInfo] = useState(null);
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [unmaskedPii, setUnmaskedPii] = useState(null);
  const [unmaskReason, setUnmaskReason] = useState("");
  const [unmasking, setUnmasking] = useState(false);

  const [kycReason, setKycReason] = useState("");
  const [kycMode, setKycMode] = useState(customer?.kycMode || "in_person");
  const [approvalRejectReason, setApprovalRejectReason] = useState("");
  const [lifecycleTarget, setLifecycleTarget] = useState("active");
  const [lifecycleReason, setLifecycleReason] = useState("");
  const [transferBranchId, setTransferBranchId] = useState("");
  const [transferReason, setTransferReason] = useState("");

  const [docUpload, setDocUpload] = useState({
    docCategory: "identity",
    docType: "aadhaar",
    maskedNumber: "",
    fileName: "",
    mimeType: "",
    contentBase64: "",
  });

  const [saving, setSaving] = useState(false);
  const [kycSaving, setKycSaving] = useState(false);
  const [docUploading, setDocUploading] = useState(false);
  const [docLoadingId, setDocLoadingId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docReviewReason, setDocReviewReason] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");
  const lastCustomerIdRef = useRef(null);

  const load360Summary = useCallback(async (customerId) => {
    if (!customerId) return;
    try {
      setLoading360(true);
      const { data } = await api.get(`/customers/${customerId}/summary-360`);
      if (data?.data?.customer) {
        setDetails(data.data.customer);
        setPortfolio({
          accounts: data.data.accounts || [],
          fixedDeposits: data.data.fixedDeposits || [],
          recurringDeposits: data.data.recurringDeposits || [],
          loans: data.data.loans || [],
        });
      }
    } catch {
      // keep base customer object if summary fails
    } finally {
      setLoading360(false);
    }
  }, []);

  useEffect(() => {
    const incomingId = customer?._id || null;
    const isNewCustomer = incomingId !== lastCustomerIdRef.current;
    lastCustomerIdRef.current = incomingId;

    setDetails(customer);

    if (!isNewCustomer) {
      return;
    }

    setActiveTab("profile");
    setPortalEmail(customer?.email || "");
    setTemporaryPassword("");
    setPortalDeliveryInfo(null);
    setCopiedPwd(false);
    setUnmaskedPii(null);
    setUnmaskReason("");
    setKycReason(customer?.kycRejectionReason || "");
    setKycMode(customer?.kycMode || "in_person");
    setApprovalRejectReason("");
    setLifecycleTarget(customer?.status || "active");
    setLifecycleReason("");
    setTransferBranchId("");
    setTransferReason("");
    setDocReviewReason("");
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setPreviewDoc(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setError("");
    setMessage("");
    if (incomingId) {
      load360Summary(incomingId);
    }
  }, [customer, load360Summary]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
    };
  }, []);

  if (!details) return null;

  const docLabels = {
    aadhaar: "Aadhaar Card",
    pan: "PAN Card (Legacy)",
    passport: "Passport",
    voter_id: "Voter ID (EPIC)",
    driving_license: "Driving License",
    nrega_job_card: "NREGA Job Card",
    npr_letter: "NPR Letter",
  };

  const handleUnmaskPii = async (e) => {
    e.preventDefault();
    try {
      setUnmasking(true);
      setError("");
      const { data } = await api.post(`/customers/${details._id}/unmask-pii`, {
        reason: unmaskReason,
      });
      setUnmaskedPii(data.data);
      setUnmaskReason("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to unmask PII.");
    } finally {
      setUnmasking(false);
    }
  };

  const handleApproveOnboarding = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.post(`/customers/${details._id}/approve`);
      setDetails(data.data);
      setMessage(data.message || "Customer onboarding approved.");
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve customer.");
    } finally {
      setSaving(false);
    }
  };

  const handleRejectOnboarding = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.post(`/customers/${details._id}/reject`, {
        rejectionReason: approvalRejectReason,
      });
      setDetails(data.data);
      setApprovalRejectReason("");
      setMessage(data.message || "Customer onboarding rejected.");
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reject customer.");
    } finally {
      setSaving(false);
    }
  };

  const handleLifecycleChange = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.patch(`/customers/${details._id}/status`, {
        status: lifecycleTarget,
        reason: lifecycleReason,
      });
      setDetails(data.data);
      setLifecycleReason("");
      setMessage(data.message || "Customer lifecycle status updated.");
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update lifecycle status.");
    } finally {
      setSaving(false);
    }
  };

  const handleBranchTransfer = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.post(`/customers/${details._id}/transfer-branch`, {
        targetBranchId: transferBranchId,
        reason: transferReason,
      });
      setDetails(data.data);
      setTransferBranchId("");
      setTransferReason("");
      setMessage(data.message || "Customer transferred to new branch.");
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to transfer customer branch.");
    } finally {
      setSaving(false);
    }
  };

  const handleKycUpdate = async (kycStatus) => {
    try {
      setKycSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.patch(`/customers/${details._id}/kyc`, {
        kycStatus,
        kycMode,
        rejectionReason: kycStatus === "rejected" ? kycReason : "",
      });
      setDetails(data.data);
      setMessage(data.message || `KYC status updated to ${kycStatus}.`);
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update KYC status."
      );
    } finally {
      setKycSaving(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("KYC document file must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDocUpload((prev) => ({
        ...prev,
        fileName: file.name,
        mimeType: file.type,
        contentBase64: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    try {
      setDocUploading(true);
      setError("");
      setMessage("");
      const { data } = await api.post(
        `/customers/${details._id}/kyc-documents`,
        docUpload
      );
      setDetails(data.data);
      setDocUpload({
        docCategory: "identity",
        docType: "aadhaar",
        maskedNumber: "",
        fileName: "",
        mimeType: "",
        contentBase64: "",
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setMessage(data.message || "KYC document uploaded.");
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload KYC document.");
    } finally {
      setDocUploading(false);
    }
  };

  const closePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setPreviewDoc(null);
    setDocReviewReason("");
  };

  const handleViewDocument = async (doc) => {
    try {
      setError("");
      setDocLoadingId(doc._id);
      const res = await api.get(
        `/customers/${details._id}/kyc-documents/${doc._id}`,
        { responseType: "blob" }
      );
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const mimeType = doc.mimeType || res.data?.type || "application/octet-stream";
      const blob = new Blob([res.data], { type: mimeType });
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setPreviewDoc({ doc, url, mimeType });
      setDocReviewReason(doc.rejectionReason || "");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load KYC document preview.");
    } finally {
      setDocLoadingId(null);
    }
  };

  const handleReviewDocument = async (docId, reviewStatus) => {
    try {
      setKycSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.patch(
        `/customers/${details._id}/kyc-documents/${docId}/review`,
        {
          reviewStatus,
          rejectionReason: reviewStatus === "rejected" ? docReviewReason : "",
        }
      );
      setDetails(data.data);
      const updatedDoc = data.data?.kycDocuments?.find((d) => d._id === docId);
      if (updatedDoc && previewDoc?.doc?._id === docId) {
        setPreviewDoc((prev) => (prev ? { ...prev, doc: updatedDoc } : null));
      }
      setMessage(data.message || `Document marked ${reviewStatus}.`);
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to review document.");
    } finally {
      setKycSaving(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    try {
      setError("");
      setMessage("");
      const { data } = await api.delete(
        `/customers/${details._id}/kyc-documents/${docId}`
      );
      if (previewDoc?.doc?._id === docId) {
        closePreview();
      }
      setDetails(data.data);
      setMessage(data.message || "KYC document deleted.");
      onUpdated?.(data.data);
      load360Summary(details._id);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to remove KYC document.");
    }
  };

  const handleProvisionPortal = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setMessage("");
      setTemporaryPassword("");
      setPortalDeliveryInfo(null);
      setCopiedPwd(false);
      const { data } = await api.post(`/customers/${details._id}/portal-access`, {
        email: portalEmail,
      });
      setDetails(data.data);
      setTemporaryPassword(data.temporaryPassword || "");
      setPortalDeliveryInfo({
        emailSent: Boolean(data.emailSent),
        deliveredTo: data.deliveredTo || portalEmail,
        emailReason: data.emailReason || "",
      });
      setMessage(data.message || "One-time NetBanking temporary password generated.");
      onUpdated?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to configure portal access."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleActivateMembership = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.post(`/customers/${details._id}/membership`, {
        feeAmount: 200,
      });
      setDetails(data.data);
      setMessage(data.message || "Membership activated.");
      onUpdated?.(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to activate membership.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePortal = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.patch(`/customers/${details._id}/portal-status`, {
        portalEnabled: !details.portalEnabled,
      });
      setDetails(data.data);
      setMessage(data.message || "Portal status updated.");
      onUpdated?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update portal status."
      );
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    ["Customer ID (CIF)", details.customerCode],
    [
      "Membership Status",
      details.membershipStatus === "active"
        ? `Active Member (₹${details.membershipFeeAmount || 200} Paid)`
        : details.membershipStatus || "none",
    ],
    ["Membership ID", details.membershipId || "Not assigned"],
    ["Membership Payment Ref", details.membershipPaymentId || "-"],
    ["Membership Source", (details.membershipSource || "-").replace("_", " ")],
    [
      "Home Branch",
      details.homeBranch?.branchCode
        ? `${details.homeBranch.branchCode} - ${details.homeBranch.branchName}`
        : "Unassigned",
    ],
    ["Customer Type", (details.customerType || "individual").replace("_", " ")],
    ["Full Name", details.fullName],
    ["Father / Spouse Name", details.fatherOrSpouseName],
    ["Date of Birth", details.dateOfBirth?.slice(0, 10)],
    ["Gender", details.gender],
    ["Phone", details.phone],
    ["Email", details.email],
    ["Occupation", details.occupation],
    ["Annual Income", (details.annualIncomeRange || "").replaceAll("_", " ")],
    ["AML Risk / PEP", `${details.riskCategory || "low"}${details.pepFlag ? " (PEP)" : ""}`],
    [
      "Tax ID (PAN / Form 60)",
      details.taxIdType === "form_60"
        ? "Form 60 Declared"
        : unmaskedPii
          ? unmaskedPii.panNumber || "Not provided"
          : details.panMasked,
    ],
    [
      "Primary OVD",
      docLabels[details.kycDocumentType] || details.kycDocumentType,
    ],
    [
      "OVD Number",
      unmaskedPii
        ? unmaskedPii.kycDocumentNumber || "Not provided"
        : details.kycDocumentMasked,
    ],
    [
      "OVD Expiry Date",
      details.kycDocumentExpiry
        ? new Date(details.kycDocumentExpiry).toLocaleDateString("en-IN")
        : "-",
    ],
    [
      "Aadhaar Number",
      unmaskedPii ? unmaskedPii.aadhaarNumber || "Not provided" : details.aadhaarMasked,
    ],
    ["KYC Status", details.kycStatus],
    [
      "Next Re-KYC Date",
      details.kycNextReviewDate
        ? new Date(details.kycNextReviewDate).toLocaleDateString("en-IN")
        : "-",
    ],
    ["Lifecycle Status", (details.status || "active").replace("_", " ")],
    ["Approval Status", details.approvalStatus || "approved"],
    [
      "Permanent Address",
      [
        details.address?.line1,
        details.address?.line2,
        details.address?.city,
        details.address?.state,
        details.address?.pincode,
      ]
        .filter(Boolean)
        .join(", "),
    ],
    [
      "Current / Correspondence Address",
      details.currentAddress?.sameAsPermanent === false
        ? [
            details.currentAddress?.line1,
            details.currentAddress?.line2,
            details.currentAddress?.city,
            details.currentAddress?.state,
            details.currentAddress?.pincode,
          ]
            .filter(Boolean)
            .join(", ")
        : "Same as Permanent Address",
    ],
    [
      "Residence & Tenure",
      details.currentAddress?.residenceType || details.currentAddress?.yearsAtCurrentAddress !== null && details.currentAddress?.yearsAtCurrentAddress !== undefined
        ? `${(details.currentAddress?.residenceType || "-").replace("_", " ")}${
            details.currentAddress?.yearsAtCurrentAddress !== null &&
            details.currentAddress?.yearsAtCurrentAddress !== undefined
              ? ` (${details.currentAddress.yearsAtCurrentAddress} yrs)`
              : ""
          }`
        : "-",
    ],
    ...(details.ovdCoversCurrentAddress === false
      ? [
          [
            "Current Address Proof",
            details.addressProof?.docType
              ? `${details.addressProof.docType.replace("_", " ")}${
                  details.addressProof.maskedNumber ? ` (${details.addressProof.maskedNumber})` : ""
                }`
              : "Not provided",
          ],
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">
            {details.fullName}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            CIF: {details.customerCode} • Status:{" "}
            <span className="capitalize font-medium text-gray-800">
              {(details.status || "active").replace("_", " ")}
            </span>{" "}
            • KYC:{" "}
            <span className="capitalize font-medium text-gray-800">
              {details.kycStatus || "pending"}
            </span>{" "}
            • Membership:{" "}
            <span className="capitalize font-medium text-gray-800">
              {details.membershipStatus === "active"
                ? `Active (${details.membershipId || "₹200 Paid"})`
                : details.membershipStatus || "none"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 border rounded-lg p-1 bg-gray-50">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                activeTab === id
                  ? "bg-blue-900 text-white"
                  : "text-gray-700 hover:bg-gray-200"
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-2.5 text-xs text-green-700">
          {message}
        </div>
      )}

      {/* TAB 1: PROFILE & GOVERNANCE */}
      {activeTab === "profile" && (
        <div className="space-y-5">
          {details.membershipStatus !== "active" && canApprove && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-blue-950">
                  Paid Membership Required (₹200)
                </h4>
                <p className="text-xs text-blue-800">
                  Only active paid members can open Savings Accounts, FD, RD, or apply for Loans. Record in-branch ₹200 membership if not already synced from Utkal Finance website.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleActivateMembership}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <CheckCircle size={14} />
                Activate ₹200 Membership
              </button>
            </div>
          )}

          {details.status === "pending_approval" && canApprove && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-amber-900">
                    Maker-Checker Onboarding Approval Required
                  </h4>
                  <p className="text-xs text-amber-800">
                    Review customer details before activating this CIF. A different officer from the creator must approve.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleApproveOnboarding}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-50"
                >
                  <CheckCircle size={14} />
                  Approve & Activate
                </button>
              </div>
              <form onSubmit={handleRejectOnboarding} className="flex flex-wrap gap-2">
                <input
                  value={approvalRejectReason}
                  onChange={(e) => setApprovalRejectReason(e.target.value)}
                  required
                  minLength={5}
                  placeholder="Rejection reason (min 5 chars)..."
                  className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  <XCircle size={14} />
                  Reject Onboarding
                </button>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {fields.map(([label, value]) => (
              <div key={label} className="border-b pb-3">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-sm font-medium text-gray-800 mt-1 capitalize">
                  {value || "Not provided"}
                </p>
              </div>
            ))}
          </div>

          {details.guardian?.name && (
            <div className="rounded-lg border bg-gray-50 p-3 text-xs text-gray-700">
              <strong>Guardian:</strong> {details.guardian.name} ({details.guardian.relationship})
              {details.guardian.phone ? ` • ${details.guardian.phone}` : ""}
            </div>
          )}

          {canUnmaskPii && (details.hasAadhaar || details.hasPan || details.hasKycDocument) && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-gray-700">
                  {unmaskedPii
                    ? "Unmasked PII active (logged in audit trail)"
                    : "Sensitive KYC numbers are masked by default"}
                </p>
                {unmaskedPii && (
                  <button
                    type="button"
                    onClick={() => setUnmaskedPii(null)}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    Re-mask
                  </button>
                )}
              </div>
              {!unmaskedPii && (
                <form onSubmit={handleUnmaskPii} className="flex flex-wrap gap-2">
                  <input
                    value={unmaskReason}
                    onChange={(e) => setUnmaskReason(e.target.value)}
                    required
                    minLength={5}
                    placeholder="Reason for unmasking PII (min 5 chars)..."
                    className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={unmasking}
                    className="rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-100 disabled:opacity-50"
                  >
                    {unmasking ? "Revealing..." : "Reveal PII"}
                  </button>
                </form>
              )}
            </div>
          )}

          {canManageLifecycle && details.approvalStatus === "approved" && (
            <form
              onSubmit={handleLifecycleChange}
              className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2"
            >
              <h4 className="text-sm font-semibold text-gray-900">
                Lifecycle Status Transition
              </h4>
              <div className="flex flex-wrap gap-2">
                <select
                  value={lifecycleTarget}
                  onChange={(e) => setLifecycleTarget(e.target.value)}
                  className="rounded-lg border bg-white px-3 py-1.5 text-xs"
                >
                  <option value="active">Active</option>
                  <option value="dormant">Dormant</option>
                  <option value="frozen">Frozen (AML / Hold)</option>
                  <option value="deceased">Deceased</option>
                  <option value="closed">Closed</option>
                </select>
                <input
                  value={lifecycleReason}
                  onChange={(e) => setLifecycleReason(e.target.value)}
                  required
                  minLength={5}
                  placeholder="Mandatory reason (min 5 chars)..."
                  className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                >
                  Update Status
                </button>
              </div>
              {details.statusReason && (
                <p className="text-xs text-gray-500">
                  Last status note: {details.statusReason}
                </p>
              )}
            </form>
          )}

          {canApprove && branches.length > 0 && !["closed", "deceased"].includes(details.status) && (
            <form
              onSubmit={handleBranchTransfer}
              className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2"
            >
              <h4 className="text-sm font-semibold text-gray-900">
                Home Branch Transfer (Audited)
              </h4>
              <div className="flex flex-wrap gap-2">
                <select
                  required
                  value={transferBranchId}
                  onChange={(e) => setTransferBranchId(e.target.value)}
                  className="rounded-lg border bg-white px-3 py-1.5 text-xs"
                >
                  <option value="">Select destination branch</option>
                  {branches
                    .filter((b) => String(b._id) !== String(details.homeBranch?._id || details.homeBranch || ""))
                    .map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.branchCode} - {b.branchName}
                      </option>
                    ))}
                </select>
                <input
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  required
                  minLength={5}
                  placeholder="Transfer reason (min 5 chars)..."
                  className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  Transfer Branch
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: ACCOUNTS & PRODUCTS 360 */}
      {activeTab === "portfolio" && (
        <div className="space-y-4">
          {loading360 ? (
            <p className="text-sm text-gray-500 py-6 text-center">Loading 360° portfolio...</p>
          ) : (
            <>
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">
                  Linked Accounts ({portfolio.accounts.length})
                </h4>
                {portfolio.accounts.length === 0 ? (
                  <p className="text-xs text-gray-500 border rounded-lg p-3">No accounts opened yet.</p>
                ) : (
                  <div className="space-y-2">
                    {portfolio.accounts.map((acc) => (
                      <div key={acc._id} className="flex items-center justify-between rounded-lg border p-3 text-xs">
                        <div>
                          <p className="font-semibold text-gray-900">{acc.accountNumber}</p>
                          <p className="text-gray-500 capitalize">
                            {acc.accountType?.replace("_", " ")} • {acc.accountMode} • {acc.status}
                          </p>
                        </div>
                        <p className="font-bold text-blue-900">{formatINR(acc.balancePaise)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">
                    Fixed & Recurring Deposits ({portfolio.fixedDeposits.length + portfolio.recurringDeposits.length})
                  </h4>
                  <div className="space-y-2">
                    {portfolio.fixedDeposits.map((fd) => (
                      <div key={fd._id} className="rounded-lg border p-2.5 text-xs flex justify-between">
                        <span>FD {fd.fdNumber} ({fd.status})</span>
                        <strong>{formatINR(fd.principalPaise)}</strong>
                      </div>
                    ))}
                    {portfolio.recurringDeposits.map((rd) => (
                      <div key={rd._id} className="rounded-lg border p-2.5 text-xs flex justify-between">
                        <span>RD {rd.rdNumber} ({rd.status})</span>
                        <strong>{formatINR(rd.monthlyInstallmentPaise)}/mo</strong>
                      </div>
                    ))}
                    {portfolio.fixedDeposits.length + portfolio.recurringDeposits.length === 0 && (
                      <p className="text-xs text-gray-500 border rounded-lg p-3">No term deposits.</p>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">
                    Loans ({portfolio.loans.length})
                  </h4>
                  <div className="space-y-2">
                    {portfolio.loans.map((loan) => (
                      <div key={loan._id} className="rounded-lg border p-2.5 text-xs flex justify-between">
                        <span>{loan.loanNumber} ({loan.status})</span>
                        <strong>{formatINR(loan.outstandingPrincipalPaise ?? loan.principalPaise)}</strong>
                      </div>
                    ))}
                    {portfolio.loans.length === 0 && (
                      <p className="text-xs text-gray-500 border rounded-lg p-3">No loans on file.</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: KYC & DOCUMENTS */}
      {activeTab === "kyc" && (() => {
        const docs = details.kycDocuments || [];
        const hasIdentityDoc = docs.some(
          (d) => d.docCategory === "identity" && d.reviewStatus !== "rejected"
        );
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
        const kycReadyToVerify = hasIdentityDoc && hasAddressDoc;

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
              onSubmit={handleUploadDocument}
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
                  onChange={(e) => setDocUpload((p) => ({ ...p, maskedNumber: e.target.value }))}
                  placeholder="Masked ref (e.g. XXXX-1234)"
                  className="rounded-lg border bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileSelect}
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
              <p className="text-xs text-gray-500 border rounded-lg p-3">No encrypted documents uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {docs.map((doc) => (
                  <div key={doc._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-xs">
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
                        {doc.uploadedBy?.name ? ` • Uploaded by ${doc.uploadedBy.name}` : ""}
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
                        onClick={() => handleViewDocument(doc)}
                        className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                      >
                        <Eye size={12} />
                        {docLoadingId === doc._id ? "Loading..." : "Preview"}
                      </button>
                      {canUpdateCustomer && (
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc._id)}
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
                    Document Preview: {previewDoc.doc.docCategory} — {previewDoc.doc.docType?.replace("_", " ")}
                  </h4>
                  <p className="text-xs text-gray-500">
                    {previewDoc.doc.fileName} • Status: {previewDoc.doc.reviewStatus || "pending"}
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
                    onClick={closePreview}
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
                  <p><span className="text-gray-500">Name:</span> <strong>{details.fullName}</strong></p>
                  <p><span className="text-gray-500">Father/Spouse:</span> {details.fatherOrSpouseName || "-"}</p>
                  <p><span className="text-gray-500">DOB:</span> {details.dateOfBirth?.slice(0, 10)}</p>
                  <p>
                    <span className="text-gray-500">Primary OVD:</span>{" "}
                    {docLabels[details.kycDocumentType] || details.kycDocumentType || "-"} ({details.kycDocumentMasked || "-"})
                  </p>
                  <p><span className="text-gray-500">PAN / Tax ID:</span> {details.taxIdType === "form_60" ? "Form 60" : details.panMasked || "-"}</p>
                  <p>
                    <span className="text-gray-500">Permanent Address:</span>{" "}
                    {[details.address?.line1, details.address?.city, details.address?.state, details.address?.pincode].filter(Boolean).join(", ") || "-"}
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
                          disabled={kycSaving || previewDoc.doc.reviewStatus === "verified"}
                          onClick={() => handleReviewDocument(previewDoc.doc._id, "verified")}
                          className="flex-1 rounded bg-green-700 px-2 py-1.5 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-40"
                        >
                          Approve Doc
                        </button>
                        <button
                          type="button"
                          disabled={kycSaving}
                          onClick={() => handleReviewDocument(previewDoc.doc._id, "rejected")}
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

              {!kycReadyToVerify && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Upload required KYC proof(s) above ({!hasIdentityDoc ? "Identity/OVD Proof" : ""}{!hasIdentityDoc && !hasAddressDoc ? " & " : ""}{!hasAddressDoc ? "Current Address Proof" : ""}) before KYC can be verified.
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
                  disabled={kycSaving || details.kycStatus === "verified" || !kycReadyToVerify}
                  onClick={() => handleKycUpdate("verified")}
                  className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-40"
                >
                  Verify KYC
                </button>
                <button
                  type="button"
                  disabled={kycSaving || details.kycStatus === "rejected"}
                  onClick={() => handleKycUpdate("rejected")}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-40"
                >
                  Reject KYC
                </button>
                {details.kycStatus !== "pending" && (
                  <button
                    type="button"
                    disabled={kycSaving}
                    onClick={() => handleKycUpdate("pending")}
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
                  <div key={idx} className="rounded border px-3 py-2 text-xs flex justify-between text-gray-700">
                    <span>
                      <strong className="capitalize">{item.status}</strong>
                      {item.reason ? ` — ${item.reason}` : ""}
                      {item.reviewedBy?.name ? ` (${item.reviewedBy.name})` : ""}
                    </span>
                    <span className="text-gray-400">
                      {item.reviewedAt ? new Date(item.reviewedAt).toLocaleString("en-IN") : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        );
      })()}

      {/* TAB 4: NETBANKING PORTAL */}
      {activeTab === "portal" && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">
                Customer NetBanking Portal Access
              </h4>
              <p className="text-xs text-gray-500">
                {details.user
                  ? `Linked Login: ${details.user.email || details.email}`
                  : "Not provisioned yet"}
                {details.user?.mustChangePassword ? " • Password reset pending first login" : ""}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                details.portalEnabled
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-200 text-gray-700"
              }`}
            >
              {details.portalEnabled ? "Portal Active" : "Portal Inactive"}
            </span>
          </div>

          {portalDeliveryInfo?.emailSent && (
            <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-xs text-green-900 flex items-start gap-2">
              <Mail size={16} className="mt-0.5 shrink-0 text-green-700" />
              <div>
                <p className="font-semibold">
                  Temporary password emailed to {portalDeliveryInfo.deliveredTo}
                </p>
                <p className="text-green-800 mt-0.5">
                  For security, the password is not displayed to staff once emailed. The customer must change it on first login.
                </p>
              </div>
            </div>
          )}

          {temporaryPassword && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
              <p className="font-semibold">
                One-Time Temporary Password (shown once — customer must change on first login):
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-200 bg-white px-3 py-2">
                <div>
                  <p className="text-[11px] text-gray-500">
                    Login Email: <strong>{details.user?.email || portalEmail}</strong>
                  </p>
                  <p className="font-mono text-sm font-bold text-gray-900 select-all">
                    {temporaryPassword}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(temporaryPassword);
                    setCopiedPwd(true);
                    setTimeout(() => setCopiedPwd(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-200"
                >
                  {copiedPwd ? <Check size={13} /> : <Copy size={13} />}
                  {copiedPwd ? "Copied" : "Copy"}
                </button>
              </div>
              {portalDeliveryInfo?.emailReason && (
                <p className="text-[11px] text-amber-800">
                  Email note: {portalDeliveryInfo.emailReason} (configure GMAIL_USER and GMAIL_APP_PASSWORD in backend/.env for automatic email delivery).
                </p>
              )}
            </div>
          )}

          {canManagePortal && details.status === "active" ? (
            details.kycStatus !== "verified" ? (
              <p className="text-xs text-amber-700">
                Verify customer KYC before enabling NetBanking portal access.
              </p>
            ) : (
              <form
                onSubmit={handleProvisionPortal}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1"
              >
                <input
                  type="email"
                  required
                  value={portalEmail}
                  onChange={(e) => setPortalEmail(e.target.value)}
                  placeholder="Portal login email"
                  className="rounded-lg border bg-white px-3 py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    {details.user ? "Issue One-Time Reset" : "Enable & Issue Temp Password"}
                  </button>
                  {details.user && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleTogglePortal}
                      className="rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                    >
                      {details.portalEnabled ? "Disable" : "Activate"}
                    </button>
                  )}
                </div>
              </form>
            )
          ) : (
            <p className="text-xs text-gray-500">
              Customer must be active and you need portal management permission to modify access.
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end border-t pt-3">
        <button
          onClick={onClose}
          className="rounded-lg bg-gray-900 text-white px-5 py-2 text-sm"
        >
          Close
        </button>
      </div>
    </div>
  );
}
