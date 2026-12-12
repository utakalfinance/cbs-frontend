import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

function ConfirmDialogInner({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  details = [],
  requireReason = false,
  reasonLabel = "Audit Reason / Remarks",
  reasonPlaceholder = "Enter reason for audit log...",
  loading = false,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading) onCancel?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loading, onCancel]);

  const isDanger = tone === "danger";
  const isWarning = tone === "warning";
  const isSuccess = tone === "success";

  const btnCls = isDanger
    ? "bg-red-700 hover:bg-red-800 text-white"
    : isWarning
      ? "bg-amber-700 hover:bg-amber-800 text-white"
      : isSuccess
        ? "bg-emerald-700 hover:bg-emerald-800 text-white"
        : "bg-blue-900 hover:bg-blue-800 text-white";

  const iconWrapCls = isDanger
    ? "bg-red-50 text-red-700 border-red-200"
    : isWarning
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : isSuccess
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-blue-50 text-blue-900 border-blue-200";

  const handleConfirmClick = () => {
    const trimmed = reason.trim();
    if (requireReason && !trimmed) {
      setReasonError("Please provide a reason before proceeding.");
      return;
    }
    onConfirm?.(trimmed);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${iconWrapCls}`}
            >
              {isSuccess ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertTriangle size={16} />
              )}
            </div>
            <h3 className="text-sm font-semibold text-slate-900 truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3">
          {message && (
            <p className="text-[13px] text-slate-600 leading-5">{message}</p>
          )}

          {Array.isArray(details) && details.length > 0 && (
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 space-y-1.5 text-xs">
              {details.map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="text-slate-500">{label}</span>
                  <span className="font-mono font-medium text-slate-900 text-right">
                    {val ?? "—"}
                  </span>
                </div>
              ))}
            </div>
          )}

          {requireReason && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                {reasonLabel} <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError("");
                }}
                placeholder={reasonPlaceholder}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
              />
              {reasonError && (
                <p className="mt-1 text-xs text-red-600">{reasonError}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3 rounded-b-lg">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleConfirmClick}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${btnCls}`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Structured banking confirmation dialog replacing native window.confirm().
 */
export default function ConfirmDialog({ open, ...props }) {
  if (!open) return null;
  return <ConfirmDialogInner {...props} />;
}
