import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  Banknote,
  Briefcase,
  CheckCircle,
  Eye,
  FileText,
  Landmark,
  Plus,
  Scissors,
  Send,
  Shield,
  ShieldCheck,
  Upload,
  Users,
  X,
  XCircle,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import usePermission from "../../hooks/usePermission";
import { LoanKfsView, LoanNocView } from "./LoanDocumentsPrint";

const formatINR = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "-";

const LOAN_STATUS_STYLE = {
  applied: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-blue-50 text-blue-700 border-blue-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  disbursed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
};

const EMI_STATUS_STYLE = {
  paid: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  overdue: {
    pill: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  pending: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
};

const ASSET_CLASS_STYLE = {
  standard: {
    label: "Standard",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  sma_0: {
    label: "SMA-0",
    cls: "border-amber-200 bg-amber-50 text-amber-800",
  },
  sma_1: {
    label: "SMA-1",
    cls: "border-orange-200 bg-orange-50 text-orange-800",
  },
  sma_2: {
    label: "SMA-2",
    cls: "border-rose-200 bg-rose-50 text-rose-800",
  },
  npa: {
    label: "NPA",
    cls: "border-red-300 bg-red-100 text-red-800 font-semibold",
  },
};

export default function LoanDetails({ loan, onUpdated, onClose }) {
  const { user } = useAuth();
  const { can } = usePermission();

  const [repayments, setRepayments] = useState([]);
  const [paymentMode, setPaymentMode] = useState("cash");
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const [showDocUpload, setShowDocUpload] = useState(false);
  const [docForm, setDocForm] = useState({
    documentType: "PAN / Income Proof",
    documentNumber: "",
    fileName: "",
    mimeType: "",
    contentBase64: "",
  });
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docLoadingId, setDocLoadingId] = useState(null);
  const [activePrintDoc, setActivePrintDoc] = useState(null); // "kfs" | "noc" | null
  const [prepayOpen, setPrepayOpen] = useState(false);
  const [prepayAmount, setPrepayAmount] = useState("");
  const [prepayMode, setPrepayMode] = useState("reduce_tenure");
  const [forecloseOpen, setForecloseOpen] = useState(false);
  const [foreclosureQuote, setForeclosureQuote] = useState(null);
  const [waiveForeclosureFee, setWaiveForeclosureFee] = useState(false);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const previewUrlRef = useRef("");
  const fileInputRef = useRef(null);

  const loanId = loan?._id;

  const fetchRepayments = useCallback(async () => {
    if (!loanId) return;
    try {
      const { data } = await api.get(`/loans/${loanId}/repayments`);
      setRepayments(data.data || []);
    } catch {
      // ignore
    }
  }, [loanId]);

  useEffect(() => {
    fetchRepayments();
  }, [fetchRepayments]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
    };
  }, []);

  if (!loan) return null;

  const makerId = loan.appliedBy?._id || loan.appliedBy;
  const currentUserId = user?.id || user?._id;
  const isMaker = Boolean(makerId && currentUserId && makerId === currentUserId);
  const blockedByMakerChecker = isMaker && user?.role !== "super_admin";

  const canApprove =
    can("loans.approve") && loan.status === "applied" && !blockedByMakerChecker;
  const canDisburse = can("loans.disburse") && loan.status === "approved";
  const canRepay = can("loans.repay") && loan.status === "disbursed";
  const canMarkOverdue = can("loans.approve") && loan.status === "disbursed";
  const canUploadDoc =
    can("loans.apply") && !["rejected", "closed"].includes(loan.status);

  const handleAction = async (fn) => {
    try {
      setProcessing(true);
      setError("");
      await fn();
      await fetchRepayments();
    } catch (err) {
      setError(err.response?.data?.message || "Operation failed");
    } finally {
      setProcessing(false);
    }
  };

  const handleFilePick = (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Uploaded document must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDocForm((p) => ({
        ...p,
        fileName: file.name,
        mimeType: file.type,
        contentBase64: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    await handleAction(async () => {
      const { data } = await api.post(`/loans/${loan._id}/documents`, docForm);
      setDocForm({
        documentType: "PAN / Income Proof",
        documentNumber: "",
        fileName: "",
        mimeType: "",
        contentBase64: "",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      setShowDocUpload(false);
      onUpdated?.(data.data);
    });
  };

  const closePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setPreviewDoc(null);
  };

  const handlePreviewDoc = async (doc) => {
    try {
      setError("");
      setDocLoadingId(doc._id);
      const res = await api.get(`/loans/${loan._id}/documents/${doc._id}`, {
        responseType: "blob",
      });
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const mimeType =
        doc.mimeType || res.data?.type || "application/octet-stream";
      const blob = new Blob([res.data], { type: mimeType });
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setPreviewDoc({ doc, url, mimeType });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to preview document.");
    } finally {
      setDocLoadingId(null);
    }
  };

  const loadForeclosureQuote = async (waive = false) => {
    try {
      setLoadingQuote(true);
      setError("");
      const { data } = await api.get(`/loans/${loan._id}/foreclosure-quote`, {
        params: { waiveFee: waive ? "true" : "false" },
      });
      setForeclosureQuote(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to fetch foreclosure quote."
      );
    } finally {
      setLoadingQuote(false);
    }
  };

  const handleToggleForeclose = async () => {
    if (forecloseOpen) {
      setForecloseOpen(false);
      return;
    }
    setPrepayOpen(false);
    setForecloseOpen(true);
    setWaiveForeclosureFee(false);
    await loadForeclosureQuote(false);
  };

  const handlePartPrepay = async (e) => {
    e.preventDefault();
    await handleAction(async () => {
      const { data } = await api.post(`/loans/${loan._id}/part-prepay`, {
        amount: prepayAmount,
        paymentMode,
        mode: prepayMode,
      });
      setPrepayAmount("");
      setPrepayOpen(false);
      onUpdated?.(data.data.loan);
    });
  };

  const handleConfirmForeclosure = async () => {
    await handleAction(async () => {
      const { data } = await api.post(`/loans/${loan._id}/foreclose`, {
        paymentMode,
        waiveFee: waiveForeclosureFee,
      });
      setForecloseOpen(false);
      setForeclosureQuote(null);
      onUpdated?.(data.data.loan);
    });
  };

  const handleToggleAutoDebit = async () => {
    await handleAction(async () => {
      const { data } = await api.patch(`/loans/${loan._id}/auto-debit`, {
        enabled: !loan.autoDebitEnabled,
      });
      onUpdated?.(data.data);
    });
  };

  const emp = loan.employmentProfile;
  const hasEmployment =
    emp &&
    (emp.employmentType ||
      emp.employerOrBusinessName ||
      emp.designationOrNature);
  const col = loan.collateral || {};
  const hasGoldCol = col.goldNetWeightGrams != null || col.goldValuationPaise != null;
  const hasVehicleCol = Boolean(col.vehicleMakeModel || col.vehicleExShowroomPaise);
  const hasOtherCol = Boolean(col.assetDescription || col.estimatedValuePaise != null);
  const hasCollateralSection =
    hasGoldCol || hasVehicleCol || hasOtherCol || Boolean(loan.collateralDetails);

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Printable Statements Strip */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-2xs">
        <span className="text-xs font-medium text-slate-600">
          Official Disclosures &amp; Certificates
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setActivePrintDoc((p) => (p === "kfs" ? null : "kfs"))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50 transition-colors"
          >
            <FileText size={13} className="text-blue-900" />
            {activePrintDoc === "kfs" ? "Hide KFS" : "View / Print KFS"}
          </button>
          {loan.status === "closed" && (
            <button
              type="button"
              onClick={() =>
                setActivePrintDoc((p) => (p === "noc" ? null : "noc"))
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors"
            >
              <Award size={13} />
              {activePrintDoc === "noc" ? "Hide NOC" : "View / Print Closure NOC"}
            </button>
          )}
        </div>
      </div>

      {activePrintDoc === "kfs" && (
        <LoanKfsView loan={loan} onClose={() => setActivePrintDoc(null)} />
      )}
      {activePrintDoc === "noc" && (
        <LoanNocView loan={loan} onClose={() => setActivePrintDoc(null)} />
      )}

      {/* Loan Summary Card */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 text-sm shadow-2xs">
        <div>
          <p className="text-xs text-slate-500">Loan Number</p>
          <p className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-gray-900 tabular-nums">
            {loan.loanNumber}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Borrower</p>
          <p className="mt-0.5 font-medium text-gray-900">
            {loan.customer?.fullName || "-"}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Type / Frequency / Rate</p>
          <p className="mt-0.5 font-medium text-gray-900 capitalize">
            {loan.loanProduct?.productName || `${loan.loanType} Loan`} (
            {loan.repaymentFrequency === "fortnightly"
              ? "15 Days"
              : loan.repaymentFrequency || "monthly"}
            {" • "}
            {loan.interestRate}%)
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Status</p>
          <span
            className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
              LOAN_STATUS_STYLE[loan.status] || LOAN_STATUS_STYLE.closed
            }`}
          >
            {loan.status}
          </span>
        </div>
        <div>
          <p className="text-xs text-slate-500">Principal</p>
          <p className="mt-0.5 font-mono font-semibold text-gray-900 tabular-nums">
            {formatINR(loan.principalAmount)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">
            {loan.repaymentFrequency === "daily"
              ? "Daily Installment"
              : loan.repaymentFrequency === "weekly"
                ? "Weekly Installment"
                : loan.repaymentFrequency === "fortnightly"
                  ? "15-Day Installment"
                  : "Monthly EMI"}
          </p>
          <p className="mt-0.5 font-mono font-medium text-gray-900 tabular-nums">
            {formatINR(loan.emiAmount)}
            {loan.installmentsCount ? ` × ${loan.installmentsCount}` : ""}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Outstanding Principal</p>
          <p className="mt-0.5 font-mono font-semibold text-blue-900 tabular-nums">
            {formatINR(loan.outstandingPrincipal)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Disbursement A/C</p>
          <p className="mt-0.5 font-mono text-xs sm:text-sm font-medium text-gray-900 tabular-nums">
            {loan.disbursementAccount?.accountNumber || "Cash / Counter"}
          </p>
        </div>
        {loan.loanType === "group" &&
          Array.isArray(loan.groupMembers) &&
          loan.groupMembers.length > 0 && (
            <div className="col-span-2 sm:col-span-4 border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-500">
                Group Members ({loan.groupMembers.length})
                {loan.groupName ? ` • ${loan.groupName}` : ""}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {loan.groupMembers.map((m, idx) => (
                  <span
                    key={m._id || idx}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-gray-800"
                  >
                    <span className="font-medium">{m.fullName || "-"}</span>
                    {m.customerCode && (
                      <span className="font-mono text-[11px] text-slate-500">
                        ({m.customerCode})
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        {loan.branch?.branchCode && (
          <div>
            <p className="text-xs text-slate-500">Branch</p>
            <p className="mt-0.5 text-xs font-medium text-gray-900">
              {loan.branch.branchCode} — {loan.branch.branchName}
            </p>
          </div>
        )}
        {loan.status === "disbursed" && (
          <div>
            <p className="text-xs text-slate-500">Asset Class / DPD</p>
            <span
              className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                ASSET_CLASS_STYLE[loan.assetClassification || "standard"]
                  ?.cls || ASSET_CLASS_STYLE.standard.cls
              }`}
            >
              {ASSET_CLASS_STYLE[loan.assetClassification || "standard"]
                ?.label || "Standard"}{" "}
              • {loan.dpd || 0}d
            </span>
          </div>
        )}
        {loan.purpose && (
          <div className="col-span-2 sm:col-span-2">
            <p className="text-xs text-slate-500">Purpose</p>
            <p className="mt-0.5 text-xs sm:text-sm text-gray-800">
              {loan.purpose}
            </p>
          </div>
        )}
      </div>

      {/* Standing Instruction (SI) Auto-Debit Mandate Strip */}
      {loan.disbursementAccount &&
        !["rejected", "closed"].includes(loan.status) && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs text-xs">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-900">
                  Standing Instruction (SI) Auto-Debit
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    loan.autoDebitEnabled
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  {loan.autoDebitEnabled ? "Active" : "Paused"}
                </span>
              </div>
              <p className="text-slate-500">
                Linked Savings A/C:{" "}
                <span className="font-mono font-medium text-slate-700">
                  {loan.disbursementAccount.accountNumber}
                </span>
                {loan.autoDebitLastAttemptAt && (
                  <>
                    {" "}
                    • Last run: {formatDate(loan.autoDebitLastAttemptAt)} (
                    {(loan.autoDebitLastStatus || "ran").replaceAll("_", " ")})
                  </>
                )}
              </p>
              {loan.autoDebitLastFailureReason && (
                <p className="text-amber-700">
                  Last SI note: {loan.autoDebitLastFailureReason}
                </p>
              )}
            </div>

            {can("loans.repay") && (
              <button
                type="button"
                disabled={processing}
                onClick={handleToggleAutoDebit}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  loan.autoDebitEnabled
                    ? "border-slate-300 bg-white text-gray-700 hover:bg-slate-50"
                    : "border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100"
                }`}
              >
                {loan.autoDebitEnabled ? "Pause Auto-Debit" : "Enable Auto-Debit"}
              </button>
            )}
          </div>
        )}

      {/* Origination Context: Employment, Collateral & Guarantor */}
      {(hasEmployment || hasCollateralSection || loan.guarantor?.hasGuarantor) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hasEmployment && (
            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <Briefcase size={15} className="text-blue-900" />
                <span className="font-semibold uppercase tracking-wide text-slate-600">
                  Employment &amp; Income
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500">Type</span>
                  <p className="font-medium capitalize text-gray-900">
                    {(emp.employmentType || "-").replaceAll("_", " ")}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Experience</span>
                  <p className="font-mono font-medium text-gray-900">
                    {emp.workExperienceYears != null
                      ? `${emp.workExperienceYears} yrs`
                      : "-"}
                  </p>
                </div>
                {emp.employerOrBusinessName && (
                  <div className="col-span-2">
                    <span className="text-slate-500">Employer / Business</span>
                    <p className="font-medium text-gray-900">
                      {emp.employerOrBusinessName}
                      {emp.designationOrNature
                        ? ` (${emp.designationOrNature})`
                        : ""}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {loan.guarantor?.hasGuarantor && (
            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <Users size={15} className="text-blue-900" />
                <span className="font-semibold uppercase tracking-wide text-slate-600">
                  Guarantor / Co-Signer
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500">Name</span>
                  <p className="font-medium text-gray-900">
                    {loan.guarantor.fullName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Relationship</span>
                  <p className="font-medium text-gray-900">
                    {loan.guarantor.relationship}
                  </p>
                </div>
                {loan.guarantor.phone && (
                  <div>
                    <span className="text-slate-500">Mobile</span>
                    <p className="font-mono text-gray-900">
                      {loan.guarantor.phone}
                    </p>
                  </div>
                )}
                {loan.guarantor.panNumber && (
                  <div>
                    <span className="text-slate-500">PAN</span>
                    <p className="font-mono text-gray-900">
                      {loan.guarantor.panNumber}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {hasCollateralSection && (
            <div className="md:col-span-2 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <Shield size={15} className="text-blue-900" />
                  <span className="font-semibold uppercase tracking-wide text-slate-600">
                    Collateral &amp; Security Valuation
                  </span>
                </div>
                {col.ltvPercent != null && (
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono font-semibold text-blue-900 tabular-nums">
                    LTV {col.ltvPercent}%
                  </span>
                )}
              </div>

              {hasGoldCol && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-500">Gross / Net Weight</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.goldGrossWeightGrams ?? "-"}g /{" "}
                      {col.goldNetWeightGrams ?? "-"}g
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Purity &amp; Rate</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.goldPurityKarat ? `${col.goldPurityKarat}K` : "-"} •{" "}
                      {col.goldRatePerGramPaise
                        ? `${formatINR(col.goldRatePerGramPaise / 100)}/g`
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Appraised Value</span>
                    <p className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {col.goldValuationPaise != null
                        ? formatINR(col.goldValuationPaise / 100)
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Packet Ref</span>
                    <p className="font-mono font-medium text-gray-900">
                      {col.goldPacketNumber || "-"}
                    </p>
                  </div>
                </div>
              )}

              {hasVehicleCol && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-500">Vehicle</span>
                    <p className="font-medium text-gray-900">
                      {col.vehicleMakeModel || "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">IDV / Ex-Showroom</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.vehicleExShowroomPaise != null
                        ? formatINR(col.vehicleExShowroomPaise / 100)
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">RC Number</span>
                    <p className="font-mono font-medium text-gray-900">
                      {col.vehicleRegistrationNo || "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Chassis / Dealer</span>
                    <p className="font-mono text-gray-800">
                      {col.vehicleChassisNo || col.dealerName || "-"}
                    </p>
                  </div>
                </div>
              )}

              {hasOtherCol && !hasGoldCol && !hasVehicleCol && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">Security Description</span>
                    <p className="font-medium text-gray-900">
                      {col.assetDescription || "-"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Estimated Value</span>
                    <p className="font-mono font-medium text-gray-900 tabular-nums">
                      {col.estimatedValuePaise != null
                        ? formatINR(col.estimatedValuePaise / 100)
                        : "-"}
                    </p>
                  </div>
                </div>
              )}

              {loan.collateralDetails && (
                <p className="text-slate-600 pt-1">
                  <strong>Notes:</strong> {loan.collateralDetails}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Documents Verification & Upload Card */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Submitted Documents ({loan.documents?.length || 0})
          </p>
          {canUploadDoc && (
            <button
              type="button"
              onClick={() => setShowDocUpload((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
            >
              <Plus size={13} />
              {showDocUpload ? "Cancel Upload" : "Upload Document"}
            </button>
          )}
        </div>

        {showDocUpload && (
          <form
            onSubmit={handleUploadDoc}
            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={docForm.documentType}
                onChange={(e) =>
                  setDocForm((p) => ({ ...p, documentType: e.target.value }))
                }
                placeholder="Document type *"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                required
                value={docForm.documentNumber}
                onChange={(e) =>
                  setDocForm((p) => ({ ...p, documentNumber: e.target.value }))
                }
                placeholder="Reference / Document number *"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50 cursor-pointer">
                <Upload size={13} className="text-blue-900" />
                <span>
                  {docForm.fileName
                    ? docForm.fileName
                    : "Choose PDF / Image (≤ 2 MB)"}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => handleFilePick(e.target.files?.[0])}
                  className="sr-only"
                />
              </label>

              <button
                type="submit"
                disabled={processing || !docForm.contentBase64}
                className="rounded-lg bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {processing ? "Uploading..." : "Encrypt & Upload"}
              </button>
            </div>
          </form>
        )}

        {loan.documents?.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {loan.documents.map((doc, idx) => (
              <div
                key={doc._id || idx}
                className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 text-xs sm:text-sm"
              >
                <div>
                  <span>
                    <strong className="text-gray-900">{doc.documentType}:</strong>{" "}
                    <span className="font-mono text-slate-700">
                      {doc.documentNumber}
                    </span>
                  </span>
                  {doc.fileName && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      File: {doc.fileName}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {doc.fileName && doc._id && (
                    <button
                      type="button"
                      disabled={docLoadingId === doc._id}
                      onClick={() => handlePreviewDoc(doc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye size={13} />
                      {docLoadingId === doc._id ? "Loading..." : "View File"}
                    </button>
                  )}

                  {doc.verified ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700 font-medium">
                      <ShieldCheck size={13} /> Verified
                    </span>
                  ) : can("loans.approve") ? (
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() =>
                        handleAction(async () => {
                          const { data } = await api.patch(
                            `/loans/${loan._id}/verify-document`,
                            doc._id ? { docId: doc._id } : { index: idx }
                          );
                          onUpdated?.(data.data);
                        })
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
                    >
                      Mark Verified
                    </button>
                  ) : (
                    <span className="text-xs text-amber-700">
                      Pending verification
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            No supporting documents attached yet.
          </p>
        )}

        {previewDoc && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-900">
                Preview: {previewDoc.doc.fileName}
              </span>
              <button
                type="button"
                onClick={closePreview}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-200"
                aria-label="Close preview"
              >
                <X size={15} />
              </button>
            </div>
            {previewDoc.mimeType === "application/pdf" ? (
              <iframe
                src={previewDoc.url}
                title={previewDoc.doc.fileName}
                className="h-80 w-full rounded-lg border border-slate-200 bg-white"
              />
            ) : (
              <img
                src={previewDoc.url}
                alt={previewDoc.doc.fileName}
                className="max-h-80 rounded-lg border border-slate-200 object-contain mx-auto bg-white"
              />
            )}
          </div>
        )}
      </div>

      {rejectMode && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAction(async () => {
              const { data } = await api.patch(`/loans/${loan._id}/reject`, {
                rejectionReason,
              });
              setRejectMode(false);
              onUpdated?.(data.data);
            });
          }}
          className="rounded-xl border border-red-200 bg-white p-4 space-y-3 shadow-2xs"
        >
          <label className="block text-xs font-medium text-red-900">
            Loan Rejection Reason *
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
            rows={2}
            placeholder="Enter loan rejection reason..."
            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectMode(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700"
            >
              Confirm Reject
            </button>
          </div>
        </form>
      )}

      {/* Action Controls Bar */}
      {(canApprove || canDisburse || canMarkOverdue || canRepay) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap gap-2">
            {canApprove && (
              <>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() =>
                    handleAction(async () => {
                      const { data } = await api.patch(
                        `/loans/${loan._id}/approve`
                      );
                      onUpdated?.(data.data);
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors"
                >
                  <CheckCircle size={15} /> Approve Loan
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setRejectMode(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
                >
                  <XCircle size={15} /> Reject
                </button>
              </>
            )}

            {canDisburse && (
              <button
                type="button"
                disabled={processing}
                onClick={() =>
                  handleAction(async () => {
                    const { data } = await api.post(
                      `/loans/${loan._id}/disburse`
                    );
                    onUpdated?.(data.data);
                  })
                }
                className="flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors"
              >
                <Send size={15} /> Disburse Funds
              </button>
            )}

            {canMarkOverdue && (
              <button
                type="button"
                disabled={processing}
                onClick={() =>
                  handleAction(async () => {
                    const { data } = await api.post(
                      `/loans/${loan._id}/mark-overdue`
                    );
                    onUpdated?.(data.data);
                  })
                }
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-slate-50 transition-colors"
              >
                <AlertTriangle size={15} className="text-amber-600" /> Check Overdue / Penalties
              </button>
            )}

            {canRepay && (
              <>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => {
                    setForecloseOpen(false);
                    setPrepayOpen((p) => !p);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-900 hover:bg-blue-100 transition-colors"
                >
                  <Scissors size={15} /> Part-Prepay
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleToggleForeclose}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  <Landmark size={15} /> Foreclose Loan
                </button>
              </>
            )}
          </div>

          {canRepay && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-slate-600">Repayment Mode:</span>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 outline-none focus:border-blue-800"
              >
                <option value="cash">Cash</option>
                {loan.disbursementAccount && (
                  <option value="account_debit">Debit Savings A/C</option>
                )}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Part-Prepayment Panel */}
      {prepayOpen && canRepay && (
        <form
          onSubmit={handlePartPrepay}
          className="rounded-xl border border-blue-200 bg-white p-4 space-y-3 shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h4 className="text-sm font-semibold text-gray-900">
              Part-Prepayment (Principal Reduction)
            </h4>
            <button
              type="button"
              onClick={() => setPrepayOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={15} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Prepayment Amount (INR) * (Max &lt;{" "}
                {formatINR(loan.outstandingPrincipal)})
              </label>
              <input
                type="number"
                required
                min="100"
                step="0.01"
                value={prepayAmount}
                onChange={(e) => setPrepayAmount(e.target.value)}
                placeholder="e.g. 10000"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Schedule Recalculation Mode
              </label>
              <select
                value={prepayMode}
                onChange={(e) => setPrepayMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="reduce_tenure">
                  Shorten Tenure (Keep Existing EMI)
                </option>
                <option value="reduce_emi">
                  Lower Monthly EMI (Keep Remaining Tenure)
                </option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrepayOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="rounded-lg bg-blue-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {processing ? "Processing..." : "Apply Part-Prepayment"}
            </button>
          </div>
        </form>
      )}

      {/* Foreclosure Quote & Settlement Panel */}
      {forecloseOpen && canRepay && (
        <div className="rounded-xl border border-amber-200 bg-white p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h4 className="text-sm font-semibold text-gray-900">
              Early Loan Foreclosure Settlement Quote
            </h4>
            <button
              type="button"
              onClick={() => setForecloseOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={15} />
            </button>
          </div>

          {loadingQuote ? (
            <p className="text-xs text-slate-500">Calculating payoff quote...</p>
          ) : foreclosureQuote ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <div>
                  <span className="text-slate-500">Outstanding Principal</span>
                  <p className="font-mono font-semibold text-gray-900 tabular-nums">
                    {formatINR(foreclosureQuote.outstandingPrincipal)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">
                    Accrued Interest ({foreclosureQuote.elapsedDays}d)
                  </span>
                  <p className="font-mono font-medium text-gray-900 tabular-nums">
                    {formatINR(foreclosureQuote.accruedInterest)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Penalties + Fee</span>
                  <p className="font-mono font-medium text-amber-800 tabular-nums">
                    {formatINR(
                      (foreclosureQuote.unpaidPenalty || 0) +
                        (foreclosureQuote.foreclosureCharge || 0)
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Total Payoff</span>
                  <p className="font-mono text-sm font-bold text-blue-900 tabular-nums">
                    {formatINR(foreclosureQuote.totalPayable)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {foreclosureQuote.canWaiveFee ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={waiveForeclosureFee}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setWaiveForeclosureFee(checked);
                        loadForeclosureQuote(checked);
                      }}
                      className="rounded border-gray-300 accent-blue-900"
                    />
                    Waive foreclosure charge ({foreclosureQuote.foreclosureChargePercent}% → 0%)
                  </label>
                ) : (
                  <span className="text-xs text-slate-500">
                    Collection Mode:{" "}
                    <strong>
                      {paymentMode === "account_debit"
                        ? "Debit Savings A/C"
                        : "Cash"}
                    </strong>
                  </span>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setForecloseOpen(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleConfirmForeclosure}
                    className="rounded-lg bg-amber-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-800 disabled:opacity-50"
                  >
                    {processing
                      ? "Settling..."
                      : "Confirm Foreclosure & Close Loan"}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* EMI Schedule Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="border-b border-slate-100 px-4 py-3">
          <h3 className="text-sm font-semibold text-gray-900">
            EMI Amortization Schedule
          </h3>
        </div>
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50/95 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Due Date</th>
                <th className="px-3 py-2.5 text-right">EMI</th>
                <th className="px-3 py-2.5 text-right">Principal</th>
                <th className="px-3 py-2.5 text-right">Interest</th>
                <th className="px-3 py-2.5 text-right">Penalty</th>
                <th className="px-3 py-2.5">Status</th>
                {canRepay && <th className="px-3 py-2.5 text-right">Pay</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(loan.emiSchedule || []).map((inst) => {
                const instStyle =
                  EMI_STATUS_STYLE[inst.status] || EMI_STATUS_STYLE.pending;
                return (
                  <tr
                    key={inst.installmentNumber}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-700 tabular-nums">
                      #{inst.installmentNumber}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums">
                      {formatDate(inst.dueDate)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-gray-900 tabular-nums">
                      {formatINR(inst.emiPaise / 100)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {formatINR(inst.principalPaise / 100)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {formatINR(inst.interestPaise / 100)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-red-700 tabular-nums">
                      {formatINR((inst.penaltyPaise || 0) / 100)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${instStyle.pill}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${instStyle.dot}`}
                        />
                        {inst.status}
                      </span>
                    </td>
                    {canRepay && (
                      <td className="px-3 py-2.5 text-right">
                        {inst.status !== "paid" && (
                          <button
                            type="button"
                            disabled={processing}
                            onClick={() =>
                              handleAction(async () => {
                                const { data } = await api.post(
                                  `/loans/${loan._id}/repay`,
                                  {
                                    installmentNumber: inst.installmentNumber,
                                    paymentMode,
                                  }
                                );
                                onUpdated?.(data.data.loan);
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-900 px-2.5 py-1 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors"
                          >
                            <Banknote size={12} /> Pay
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Repayment Receipts Card */}
      {repayments.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Repayment Receipts
            </h3>
          </div>
          <div className="max-h-40 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2">Receipt #</th>
                  <th className="px-3 py-2">Type / EMI #</th>
                  <th className="px-3 py-2 text-right">Total Paid</th>
                  <th className="px-3 py-2 text-right">
                    Principal / Interest / Fee+Pen
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {repayments.map((r) => (
                  <tr key={r._id}>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {r.receiptNumber}
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {r.repaymentType === "foreclosure"
                        ? "Foreclosure"
                        : r.repaymentType === "part_prepayment"
                          ? "Part-Prepay"
                          : r.paymentMode === "auto_debit"
                            ? `#${r.installmentNumber} (SI)`
                            : `#${r.installmentNumber}`}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-gray-900 tabular-nums">
                      {formatINR(r.amount)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-600 tabular-nums">
                      {formatINR(r.principalPaidPaise / 100)} /{" "}
                      {formatINR(r.interestPaidPaise / 100)} /{" "}
                      {formatINR(
                        ((r.penaltyPaidPaise || 0) + (r.feePaidPaise || 0)) / 100
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {onClose && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
