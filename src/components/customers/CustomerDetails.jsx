import { useCallback, useEffect, useRef, useState } from "react";
import usePermission from "../../hooks/usePermission";
import { useToast } from "../../hooks/useToast";
import api from "../../lib/api";
import CustomerKycTab from "./details/CustomerKycTab";
import CustomerPortalTab from "./details/CustomerPortalTab";
import CustomerPortfolioTab from "./details/CustomerPortfolioTab";
import CustomerProfileTab from "./details/CustomerProfileTab";
import {
  buildCustomerProfileFields,
  CUSTOMER_DETAIL_TABS,
} from "./details/customerDetailsUtils";

const EMPTY_PORTFOLIO = {
  accounts: [],
  fixedDeposits: [],
  recurringDeposits: [],
  loans: [],
};

const INITIAL_DOC_UPLOAD = {
  docCategory: "identity",
  docType: "aadhaar",
  maskedNumber: "",
  fileName: "",
  mimeType: "",
  contentBase64: "",
};

function CustomerDetailsContent({
  customer,
  branches,
  initialTab = "profile",
  onUpdated,
  onClose,
}) {
  const { can } = usePermission();
  const toast = useToast();
  const canManagePortal = can("customers.portal_manage");
  const canUnmaskPii = can("customers.unmask_pii");
  const canVerifyKyc = can("customers.kyc_verify");
  const canApprove = can("customers.approve");
  const canManageLifecycle = can("customers.lifecycle_manage");
  const canUpdateCustomer = can("customers.update");

  const [activeTab, setActiveTab] = useState(() => initialTab || "profile");
  const [detailsOverride, setDetailsOverride] = useState(null);
  const [portfolio, setPortfolio] = useState(EMPTY_PORTFOLIO);
  const [loading360, setLoading360] = useState(Boolean(customer?._id));

  const [portalEmail, setPortalEmail] = useState(customer?.email || "");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [portalDeliveryInfo, setPortalDeliveryInfo] = useState(null);
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [unmaskedPii, setUnmaskedPii] = useState(null);
  const [unmaskReason, setUnmaskReason] = useState("");
  const [unmasking, setUnmasking] = useState(false);

  const [kycReason, setKycReason] = useState(customer?.kycRejectionReason || "");
  const [kycMode, setKycMode] = useState(customer?.kycMode || "in_person");
  const [kycOvdRef, setKycOvdRef] = useState("");
  const [approvalRejectReason, setApprovalRejectReason] = useState("");
  const [lifecycleTarget, setLifecycleTarget] = useState(
    customer?.status || "active"
  );
  const [lifecycleReason, setLifecycleReason] = useState("");
  const [transferBranchId, setTransferBranchId] = useState("");
  const [transferReason, setTransferReason] = useState("");

  const [docUpload, setDocUpload] = useState(INITIAL_DOC_UPLOAD);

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

  const details = detailsOverride || customer;

  const refresh360Summary = useCallback(async (customerId) => {
    if (!customerId) return;
    try {
      setLoading360(true);
      const { data } = await api.get(`/customers/${customerId}/summary-360`);
      if (data?.data?.customer) {
        setDetailsOverride(data.data.customer);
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
    const customerId = customer?._id;
    if (!customerId) return;
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get(`/customers/${customerId}/summary-360`);
        if (!cancelled && data?.data?.customer) {
          setDetailsOverride(data.data.customer);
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
        if (!cancelled) {
          setLoading360(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [customer?._id]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
    };
  }, []);

  const runCustomerAction = async ({
    request,
    fallbackError,
    fallbackMessage,
    setBusy = setSaving,
    refresh360 = true,
    afterSuccess,
  }) => {
    try {
      setBusy(true);
      setError("");
      setMessage("");
      const { data } = await request();
      if (data?.data) {
        setDetailsOverride(data.data);
        onUpdated?.(data.data);
      }
      afterSuccess?.(data);
      const msg = data?.message || fallbackMessage;
      setMessage(msg);
      toast.success(msg);
      if (refresh360) {
        refresh360Summary(details._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || fallbackError);
    } finally {
      setBusy(false);
    }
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

  const handleApproveOnboarding = () =>
    runCustomerAction({
      request: () => api.post(`/customers/${details._id}/approve`),
      fallbackError: "Failed to approve customer.",
      fallbackMessage: "Customer onboarding approved.",
    });

  const handleRejectOnboarding = (e) => {
    e.preventDefault();
    return runCustomerAction({
      request: () =>
        api.post(`/customers/${details._id}/reject`, {
          rejectionReason: approvalRejectReason,
        }),
      fallbackError: "Failed to reject customer.",
      fallbackMessage: "Customer onboarding rejected.",
      afterSuccess: () => setApprovalRejectReason(""),
    });
  };

  const handleLifecycleChange = (e) => {
    e.preventDefault();
    return runCustomerAction({
      request: () =>
        api.patch(`/customers/${details._id}/status`, {
          status: lifecycleTarget,
          reason: lifecycleReason,
        }),
      fallbackError: "Failed to update lifecycle status.",
      fallbackMessage: "Customer lifecycle status updated.",
      afterSuccess: () => setLifecycleReason(""),
    });
  };

  const handleBranchTransfer = (e) => {
    e.preventDefault();
    return runCustomerAction({
      request: () =>
        api.post(`/customers/${details._id}/transfer-branch`, {
          targetBranchId: transferBranchId,
          reason: transferReason,
        }),
      fallbackError: "Failed to transfer customer branch.",
      fallbackMessage: "Customer transferred to new branch.",
      afterSuccess: () => {
        setTransferBranchId("");
        setTransferReason("");
      },
    });
  };

  const handleKycUpdate = (kycStatus) =>
    runCustomerAction({
      request: () =>
        api.patch(`/customers/${details._id}/kyc`, {
          kycStatus,
          kycMode,
          ovdRef: kycStatus === "verified" ? kycOvdRef.trim() : "",
          rejectionReason: kycStatus === "rejected" ? kycReason : "",
        }),
      fallbackError: "Failed to update KYC status.",
      fallbackMessage: `KYC status updated to ${kycStatus}.`,
      setBusy: setKycSaving,
      afterSuccess: () => {
        if (kycStatus === "verified") setKycOvdRef("");
      },
    });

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

  const handleUploadDocument = (e) => {
    e.preventDefault();
    return runCustomerAction({
      request: () =>
        api.post(`/customers/${details._id}/kyc-documents`, docUpload),
      fallbackError: "Failed to upload KYC document.",
      fallbackMessage: "KYC document uploaded.",
      setBusy: setDocUploading,
      afterSuccess: () => {
        setDocUpload(INITIAL_DOC_UPLOAD);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      },
    });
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
      const mimeType =
        doc.mimeType || res.data?.type || "application/octet-stream";
      const blob = new Blob([res.data], { type: mimeType });
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setPreviewDoc({ doc, url, mimeType });
      setDocReviewReason(doc.rejectionReason || "");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load KYC document preview."
      );
    } finally {
      setDocLoadingId(null);
    }
  };

  const handleReviewDocument = (docId, reviewStatus) =>
    runCustomerAction({
      request: () =>
        api.patch(`/customers/${details._id}/kyc-documents/${docId}/review`, {
          reviewStatus,
          rejectionReason: reviewStatus === "rejected" ? docReviewReason : "",
        }),
      fallbackError: "Failed to review document.",
      fallbackMessage: `Document marked ${reviewStatus}.`,
      setBusy: setKycSaving,
      afterSuccess: (data) => {
        const updatedDoc = data.data?.kycDocuments?.find(
          (d) => d._id === docId
        );
        if (updatedDoc && previewDoc?.doc?._id === docId) {
          setPreviewDoc((prev) => (prev ? { ...prev, doc: updatedDoc } : null));
        }
      },
    });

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
      setDetailsOverride(data.data);
      const msg = data.message || "KYC document deleted.";
      setMessage(msg);
      toast.success(msg);
      onUpdated?.(data.data);
      refresh360Summary(details._id);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to remove KYC document."
      );
    }
  };

  const handleProvisionPortal = (e) => {
    e.preventDefault();
    setTemporaryPassword("");
    setPortalDeliveryInfo(null);
    setCopiedPwd(false);
    return runCustomerAction({
      request: () =>
        api.post(`/customers/${details._id}/portal-access`, {
          email: portalEmail,
        }),
      fallbackError: "Failed to configure portal access.",
      fallbackMessage: "One-time NetBanking temporary password generated.",
      refresh360: false,
      afterSuccess: (data) => {
        setTemporaryPassword(data.temporaryPassword || "");
        setPortalDeliveryInfo({
          emailSent: Boolean(data.emailSent),
          deliveredTo: data.deliveredTo || portalEmail,
          emailReason: data.emailReason || "",
        });
      },
    });
  };

  const handleActivateMembership = () =>
    runCustomerAction({
      request: () =>
        api.post(`/customers/${details._id}/membership`, { feeAmount: 200 }),
      fallbackError: "Failed to activate membership.",
      fallbackMessage: "Membership activated.",
      refresh360: false,
    });

  const handleTogglePortal = () =>
    runCustomerAction({
      request: () =>
        api.patch(`/customers/${details._id}/portal-status`, {
          portalEnabled: !details.portalEnabled,
        }),
      fallbackError: "Failed to update portal status.",
      fallbackMessage: "Portal status updated.",
      refresh360: false,
    });

  const fields = buildCustomerProfileFields({ details, unmaskedPii });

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
            </span>{" "}
            • NetBanking:{" "}
            <span className="font-medium text-gray-800">
              {details.portalEnabled
                ? "Enabled"
                : details.user
                  ? "Disabled"
                  : "Not Issued"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 border rounded-lg p-1 bg-gray-50">
          {CUSTOMER_DETAIL_TABS.map(({ id, label, icon: Icon }) => (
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

      {activeTab === "profile" && (
        <CustomerProfileTab
          details={details}
          fields={fields}
          branches={branches}
          canApprove={canApprove}
          canUnmaskPii={canUnmaskPii}
          canManageLifecycle={canManageLifecycle}
          saving={saving}
          unmaskedPii={unmaskedPii}
          setUnmaskedPii={setUnmaskedPii}
          unmaskReason={unmaskReason}
          setUnmaskReason={setUnmaskReason}
          unmasking={unmasking}
          onUnmaskPii={handleUnmaskPii}
          onActivateMembership={handleActivateMembership}
          onApproveOnboarding={handleApproveOnboarding}
          approvalRejectReason={approvalRejectReason}
          setApprovalRejectReason={setApprovalRejectReason}
          onRejectOnboarding={handleRejectOnboarding}
          lifecycleTarget={lifecycleTarget}
          setLifecycleTarget={setLifecycleTarget}
          lifecycleReason={lifecycleReason}
          setLifecycleReason={setLifecycleReason}
          onLifecycleChange={handleLifecycleChange}
          transferBranchId={transferBranchId}
          setTransferBranchId={setTransferBranchId}
          transferReason={transferReason}
          setTransferReason={setTransferReason}
          onBranchTransfer={handleBranchTransfer}
        />
      )}

      {activeTab === "portfolio" && (
        <CustomerPortfolioTab loading360={loading360} portfolio={portfolio} />
      )}

      {activeTab === "kyc" && (
        <CustomerKycTab
          details={details}
          canUpdateCustomer={canUpdateCustomer}
          canVerifyKyc={canVerifyKyc}
          docUpload={docUpload}
          setDocUpload={setDocUpload}
          fileInputRef={fileInputRef}
          docUploading={docUploading}
          docLoadingId={docLoadingId}
          previewDoc={previewDoc}
          docReviewReason={docReviewReason}
          setDocReviewReason={setDocReviewReason}
          kycMode={kycMode}
          setKycMode={setKycMode}
          kycOvdRef={kycOvdRef}
          setKycOvdRef={setKycOvdRef}
          kycReason={kycReason}
          setKycReason={setKycReason}
          kycSaving={kycSaving}
          onFileSelect={handleFileSelect}
          onUploadDocument={handleUploadDocument}
          onViewDocument={handleViewDocument}
          onClosePreview={closePreview}
          onReviewDocument={handleReviewDocument}
          onDeleteDocument={handleDeleteDocument}
          onKycUpdate={handleKycUpdate}
        />
      )}

      {activeTab === "portal" && (
        <CustomerPortalTab
          details={details}
          canManagePortal={canManagePortal}
          portalEmail={portalEmail}
          setPortalEmail={setPortalEmail}
          portalDeliveryInfo={portalDeliveryInfo}
          temporaryPassword={temporaryPassword}
          copiedPwd={copiedPwd}
          onCopyTempPassword={() => {
            navigator.clipboard?.writeText(temporaryPassword);
            setCopiedPwd(true);
            setTimeout(() => setCopiedPwd(false), 2000);
          }}
          saving={saving}
          onProvisionPortal={handleProvisionPortal}
          onTogglePortal={handleTogglePortal}
        />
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

export default function CustomerDetails({
  customer,
  branches = [],
  initialTab = "profile",
  onUpdated,
  onClose,
}) {
  if (!customer) return null;

  return (
    <CustomerDetailsContent
      key={`${customer._id}-${initialTab || "profile"}`}
      customer={customer}
      branches={branches}
      initialTab={initialTab}
      onUpdated={onUpdated}
      onClose={onClose}
    />
  );
}
