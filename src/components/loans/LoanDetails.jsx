import { useEffect, useState } from "react";
import { Award, FileText } from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import usePermission from "../../hooks/usePermission";
import { LoanKfsView, LoanNocView } from "./LoanDocumentsPrint";
import LoanSummarySection from "./details/LoanSummarySection";
import LoanDocumentsSection from "./details/LoanDocumentsSection";
import LoanServicingPanels from "./details/LoanServicingPanels";
import LoanScheduleAndReceipts from "./details/LoanScheduleAndReceipts";

export default function LoanDetails({ loan, onUpdated, onClose }) {
  const { user } = useAuth();
  const { can } = usePermission();

  const [repayments, setRepayments] = useState([]);
  const [paymentMode, setPaymentMode] = useState("cash");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [activePrintDoc, setActivePrintDoc] = useState(null); // "kfs" | "noc" | null

  const loanId = loan?._id;

  useEffect(() => {
    if (!loanId) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/loans/${loanId}/repayments`);
        if (!cancelled) {
          setRepayments(data.data || []);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loanId]);

  const refreshRepayments = async () => {
    if (!loanId) return;
    try {
      const { data } = await api.get(`/loans/${loanId}/repayments`);
      setRepayments(data.data || []);
    } catch {
      // ignore
    }
  };

  if (!loan) return null;

  const makerId = loan.appliedBy?._id || loan.appliedBy;
  const currentUserId = user?.id || user?._id;
  const isMaker = Boolean(
    makerId && currentUserId && makerId === currentUserId
  );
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
      await refreshRepayments();
    } catch (err) {
      setError(err.response?.data?.message || "Operation failed");
    } finally {
      setProcessing(false);
    }
  };

  const handleToggleAutoDebit = async () => {
    await handleAction(async () => {
      const { data } = await api.patch(`/loans/${loan._id}/auto-debit`, {
        enabled: !loan.autoDebitEnabled,
      });
      onUpdated?.(data.data);
    });
  };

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

      <LoanSummarySection
        loan={loan}
        canRepayAutoDebit={can("loans.repay")}
        processing={processing}
        onToggleAutoDebit={handleToggleAutoDebit}
      />

      <LoanDocumentsSection
        loanId={loan._id}
        documents={loan.documents || []}
        canUploadDoc={canUploadDoc}
        canVerifyDoc={can("loans.approve")}
        processing={processing}
        onAction={handleAction}
        onUpdated={onUpdated}
        onError={setError}
      />

      <LoanServicingPanels
        loan={loan}
        canApprove={canApprove}
        canDisburse={canDisburse}
        canMarkOverdue={canMarkOverdue}
        canRepay={canRepay}
        processing={processing}
        paymentMode={paymentMode}
        onPaymentModeChange={setPaymentMode}
        onAction={handleAction}
        onUpdated={onUpdated}
        onError={setError}
      />

      <LoanScheduleAndReceipts
        loanId={loan._id}
        emiSchedule={loan.emiSchedule || []}
        repayments={repayments}
        canRepay={canRepay}
        processing={processing}
        paymentMode={paymentMode}
        onAction={handleAction}
        onUpdated={onUpdated}
      />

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
