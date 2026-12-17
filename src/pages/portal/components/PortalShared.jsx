import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useToast } from "../../../hooks/useToast";

export { default as StatusBadge } from "../../../components/common/StatusBadge";

export function CopyButton({ value, label = "Copy", compact = false }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.info("Copied to clipboard", { duration: 2200 });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleCopy}
        title={copied ? "Copied" : label}
        aria-label={copied ? "Copied" : label}
        className="inline-flex shrink-0 items-center justify-center rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
      >
        {copied ? (
          <Check size={12} className="text-emerald-700" />
        ) : (
          <Copy size={12} />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={label}
      className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-50"
    >
      {copied ? (
        <Check size={12} className="text-emerald-700" />
      ) : (
        <Copy size={12} />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}

export function ForcePasswordBanner({
  pwdForm,
  setPwdForm,
  pwdError,
  pwdSaving,
  onSubmit,
}) {
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  return (
    <section className="rounded-lg border border-amber-300 bg-amber-50 p-5">
      <h2 className="text-sm font-semibold text-amber-950">
        Security Action Required: Set a New Password
      </h2>
      <p className="mt-1 text-xs text-amber-800">
        Your NetBanking account is currently using a temporary password issued by
        the branch. Please set a new password (minimum 8 characters) to secure
        your account.
      </p>
      <form
        onSubmit={onSubmit}
        className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3"
      >
        <div className="relative">
          <input
            type={showPwd.current ? "text" : "password"}
            required
            placeholder="Current temporary password"
            value={pwdForm.currentPassword}
            onChange={(e) =>
              setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))
            }
            className="w-full rounded-md border border-amber-300 bg-white py-2 pl-3 pr-9 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPwd((p) => ({ ...p, current: !p.current }))}
            aria-label={
              showPwd.current
                ? "Hide current password"
                : "Show current password"
            }
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
          >
            {showPwd.current ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>

        <div className="relative">
          <input
            type={showPwd.next ? "text" : "password"}
            required
            minLength={8}
            placeholder="New password (min 8 chars)"
            value={pwdForm.newPassword}
            onChange={(e) =>
              setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
            }
            className="w-full rounded-md border border-amber-300 bg-white py-2 pl-3 pr-9 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPwd((p) => ({ ...p, next: !p.next }))}
            aria-label={showPwd.next ? "Hide new password" : "Show new password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
          >
            {showPwd.next ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>

        <div className="relative">
          <input
            type={showPwd.confirm ? "text" : "password"}
            required
            minLength={8}
            placeholder="Confirm new password"
            value={pwdForm.confirmPassword}
            onChange={(e) =>
              setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))
            }
            className="w-full rounded-md border border-amber-300 bg-white py-2 pl-3 pr-9 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPwd((p) => ({ ...p, confirm: !p.confirm }))}
            aria-label={
              showPwd.confirm
                ? "Hide confirm password"
                : "Show confirm password"
            }
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
          >
            {showPwd.confirm ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
        {pwdError && (
          <p className="md:col-span-3 text-xs font-medium text-red-700">
            {pwdError}
          </p>
        )}
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={pwdSaving}
            className="rounded-md bg-blue-900 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {pwdSaving ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </section>
  );
}
