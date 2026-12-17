import { useState } from "react";
import { Building2, Eye, EyeOff, KeyRound, LogOut, ShieldCheck } from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { formatDateTime } from "../../utils/formatters";
import SideDrawer from "../common/SideDrawer";
import StatusBadge from "../common/StatusBadge";

export default function StaffProfileDrawer({
  user,
  roleLabel,
  branchBadge,
  onLogout,
  onClose,
}) {
  const { setUser } = useAuth();
  const toast = useToast();
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    try {
      setSaving(true);
      const { data } = await api.post("/auth/change-password", {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      if (data?.user) {
        setUser(data.user);
      }
      const msg = data?.message || "Password updated successfully.";
      setMessage(msg);
      toast.success(msg);
      setPwdForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SideDrawer
      variant="drawer"
      maxWidth="max-w-md"
      title="Staff Profile"
      subtitle={user?.employeeId ? `Employee ID: ${user.employeeId}` : roleLabel}
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Identity Header Card */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#0B192C] text-sm font-semibold text-white">
              {(user?.name || "U").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {user?.name || "Staff Member"}
              </p>
              <p className="truncate text-xs text-slate-500">
                {user?.email || "-"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium capitalize text-blue-900">
                  {roleLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  <Building2 size={11} className="text-blue-900" />
                  {branchBadge}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Session & Access Summary */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <ShieldCheck size={14} className="text-emerald-700" />
              Session &amp; Access Details
            </h3>
            <StatusBadge tone="success" label="Active" />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[11px] text-slate-500">Employee ID</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-900">
                {user?.employeeId || "Not Assigned"}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Branch Scope</p>
              <p className="mt-0.5 font-medium text-slate-900">{branchBadge}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Last Login</p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-700 tabular-nums">
                {user?.lastLogin
                  ? formatDateTime(user.lastLogin)
                  : "Current session"}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Audit Mode</p>
              <p className="mt-0.5 font-medium text-slate-700">
                Audit-Logged Session
              </p>
            </div>
          </div>
        </div>

        {/* Inline Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-lg border border-slate-200 bg-white p-4 space-y-3"
        >
          <div className="border-b border-slate-100 pb-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <KeyRound size={14} className="text-blue-900" />
              Change Password
            </h3>
            <p className="mt-1 text-[11px] text-slate-500">
              Minimum 8 characters including uppercase, lowercase, a number, and
              a special character.
            </p>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {message}
            </div>
          )}

          <div className="space-y-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">
                Current Password *
              </label>
              <div className="relative">
                <input
                  type={showPwd.current ? "text" : "password"}
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  placeholder="Enter current password"
                  className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-3 pr-9 text-xs outline-none focus:border-blue-900"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((p) => ({ ...p, current: !p.current }))
                  }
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
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">
                New Password *
              </label>
              <div className="relative">
                <input
                  type={showPwd.next ? "text" : "password"}
                  required
                  minLength={8}
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  placeholder="Enter new password"
                  className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-3 pr-9 text-xs outline-none focus:border-blue-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => ({ ...p, next: !p.next }))}
                  aria-label={
                    showPwd.next ? "Hide new password" : "Show new password"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPwd.next ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">
                Confirm New Password *
              </label>
              <div className="relative">
                <input
                  type={showPwd.confirm ? "text" : "password"}
                  required
                  minLength={8}
                  value={pwdForm.confirmPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({
                      ...p,
                      confirmPassword: e.target.value,
                    }))
                  }
                  placeholder="Re-enter new password"
                  className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-3 pr-9 text-xs outline-none focus:border-blue-900"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((p) => ({ ...p, confirm: !p.confirm }))
                  }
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
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-md bg-blue-900 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            {saving ? "Updating Password..." : "Update Password"}
          </button>
        </form>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-200 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition-colors"
          >
            <LogOut size={13} />
            Logout
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </SideDrawer>
  );
}
