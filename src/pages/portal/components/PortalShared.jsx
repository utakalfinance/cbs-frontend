import { useState } from "react";
import { Check, Copy } from "lucide-react";

const STATUS_BADGES = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  posted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  applied: "bg-amber-50 text-amber-800 border-amber-200",
  pending_clearing: "bg-amber-50 text-amber-800 border-amber-200",
  matured: "bg-sky-50 text-sky-700 border-sky-200",
  disbursed: "bg-sky-50 text-sky-700 border-sky-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  missed: "bg-rose-50 text-rose-700 border-rose-200",
  overdue: "bg-rose-50 text-rose-700 border-rose-200",
  frozen: "bg-rose-50 text-rose-700 border-rose-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
  inactive: "bg-slate-100 text-slate-600 border-slate-200",
  premature_closed: "bg-amber-50 text-amber-800 border-amber-200",
  renewed: "bg-slate-100 text-slate-700 border-slate-200",
};

export function StatusBadge({ status }) {
  const key = String(status || "").toLowerCase();
  const label = status ? String(status).replaceAll("_", " ") : "-";
  const cls =
    STATUS_BADGES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}
    >
      {label}
    </span>
  );
}

export function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      className="inline-flex items-center rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
    >
      {copied ? (
        <Check size={13} className="text-emerald-600" />
      ) : (
        <Copy size={13} />
      )}
    </button>
  );
}

export function ForcePasswordBanner({
  pwdForm,
  setPwdForm,
  pwdSaving,
  onSubmit,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-3"
    >
      <div>
        <h2 className="text-sm font-semibold text-amber-900">
          Action Required: Change Your Temporary Password
        </h2>
        <p className="text-xs text-amber-800">
          Please set a personal strong password (8+ chars, uppercase, lowercase,
          number, special char) to secure your NetBanking account.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="password"
          required
          value={pwdForm.currentPassword}
          onChange={(e) =>
            setPwdForm((p) => ({
              ...p,
              currentPassword: e.target.value,
            }))
          }
          placeholder="Temporary password"
          className="rounded border border-amber-300 bg-white px-3 py-2 text-xs"
        />
        <input
          type="password"
          required
          minLength={8}
          value={pwdForm.newPassword}
          onChange={(e) =>
            setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
          }
          placeholder="New strong password"
          className="rounded border border-amber-300 bg-white px-3 py-2 text-xs"
        />
        <input
          type="password"
          required
          minLength={8}
          value={pwdForm.confirmPassword}
          onChange={(e) =>
            setPwdForm((p) => ({
              ...p,
              confirmPassword: e.target.value,
            }))
          }
          placeholder="Confirm new password"
          className="rounded border border-amber-300 bg-white px-3 py-2 text-xs"
        />
        <button
          type="submit"
          disabled={pwdSaving}
          className="rounded bg-[#0F2942] px-4 py-2 text-xs font-medium text-white hover:bg-[#17395B] disabled:opacity-50"
        >
          {pwdSaving ? "Updating..." : "Update Password"}
        </button>
      </div>
    </form>
  );
}
