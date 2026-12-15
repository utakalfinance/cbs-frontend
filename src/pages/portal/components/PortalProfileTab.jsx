import { useState } from "react";
import { Building2, Eye, EyeOff, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { CopyButton, StatusBadge } from "./PortalShared";
import { formatDate, formatDateTime } from "./portalUtils";

export default function PortalProfileTab({
  overview,
  user,
  homeBranch,
  lastLoginValue,
  pwdForm,
  setPwdForm,
  pwdSaving,
  onChangePassword,
}) {
  const customer = overview.customer;
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="space-y-5">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <UserRound size={16} className="text-blue-900" />
              Personal &amp; Contact Information
            </h2>
            <StatusBadge status={customer.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="font-medium text-slate-900">
                {customer.fullName || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Customer Code (CIF)</p>
              <div className="flex items-center gap-1">
                <p className="font-mono text-xs sm:text-sm font-semibold text-blue-900">
                  {customer.customerCode}
                </p>
                <CopyButton value={customer.customerCode} />
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Mobile Number</p>
              <p className="font-mono text-slate-900">{customer.phone || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Email Address</p>
              <p className="text-slate-900 break-all">
                {customer.email || overview.security?.email || user?.email || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Father / Spouse</p>
              <p className="text-slate-900">
                {customer.fatherOrSpouseName || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Date of Birth / Gender</p>
              <p className="text-slate-900 capitalize">
                {formatDate(customer.dateOfBirth)} • {customer.gender || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Occupation</p>
              <p className="text-slate-900 capitalize">
                {customer.occupation || "-"}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">Registered Address</p>
              <p className="text-slate-900">
                {[
                  customer.address?.line1,
                  customer.address?.line2,
                  customer.address?.city,
                  customer.address?.state,
                  customer.address?.pincode,
                ]
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5 flex items-center gap-2">
            <Building2 size={16} className="text-blue-900" />
            Home Branch &amp; KYC Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Home Branch</p>
              <p className="font-medium text-slate-900">
                {homeBranch?.branchName || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Branch IFSC Code</p>
              <div className="flex items-center gap-1">
                <p className="font-mono text-xs sm:text-sm font-semibold text-slate-900">
                  {homeBranch?.ifscCode || "-"}
                </p>
                <CopyButton value={homeBranch?.ifscCode} />
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Membership ID &amp; Status</p>
              <p className="font-mono text-xs sm:text-sm font-medium text-slate-900 mt-0.5">
                {customer.membershipId || "Not assigned"}{" "}
                <span className="font-sans text-xs text-slate-500 capitalize">
                  ({customer.membershipStatus || "none"}
                  {customer.membershipFeeAmount
                    ? ` • ₹${customer.membershipFeeAmount}`
                    : ""}
                  )
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">KYC Verification Status</p>
              <div className="mt-1">
                <StatusBadge status={customer.kycStatus} />
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">KYC Verified On</p>
              <p className="text-slate-900">
                {customer.kycVerifiedAt ? formatDate(customer.kycVerifiedAt) : "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Aadhaar (Masked)</p>
              <p className="font-mono text-slate-900">
                {customer.aadhaarMasked || "Not on file"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">PAN (Masked)</p>
              <p className="font-mono text-slate-900">
                {customer.panMasked || "Not on file"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5 flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-700" />
            Session &amp; Security Overview
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Portal Login ID</p>
              <p className="font-medium text-slate-900 break-all">
                {overview.security?.email || user?.email || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Last Login</p>
              <p className="text-slate-900">
                {lastLoginValue
                  ? formatDateTime(lastLoginValue)
                  : "Current active session"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Password Status</p>
              <div className="mt-1">
                <StatusBadge
                  status={user?.mustChangePassword ? "pending" : "active"}
                />
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">NetBanking Access</p>
              <p className="font-medium text-emerald-700">
                {customer.portalEnabled ? "Enabled" : "Disabled"}
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={onChangePassword}
          className="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5 flex items-center gap-2">
              <KeyRound size={16} className="text-blue-900" />
              Change NetBanking Password
            </h2>
            <p className="mt-2 text-xs text-slate-500">
              Use at least 8 characters including uppercase, lowercase, a
              number, and a special character.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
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
                  className="w-full rounded border border-slate-300 py-2 pl-3 pr-9 text-sm"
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
                  {showPwd.current ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                New Password *
              </label>
              <div className="relative">
                <input
                  type={showPwd.next ? "text" : "password"}
                  required
                  minLength={8}
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({
                      ...p,
                      newPassword: e.target.value,
                    }))
                  }
                  placeholder="Enter new strong password"
                  className="w-full rounded border border-slate-300 py-2 pl-3 pr-9 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => ({ ...p, next: !p.next }))}
                  aria-label={
                    showPwd.next ? "Hide new password" : "Show new password"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPwd.next ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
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
                  className="w-full rounded border border-slate-300 py-2 pl-3 pr-9 text-sm"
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
                  {showPwd.confirm ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={pwdSaving}
            className="w-full rounded-md bg-blue-900 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {pwdSaving ? "Updating Password..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
