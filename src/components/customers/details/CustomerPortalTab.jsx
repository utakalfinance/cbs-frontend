import { Check, Copy, Mail } from "lucide-react";

export default function CustomerPortalTab({
  details,
  canManagePortal,
  portalEmail,
  setPortalEmail,
  portalDeliveryInfo,
  temporaryPassword,
  copiedPwd,
  onCopyTempPassword,
  saving,
  onProvisionPortal,
  onTogglePortal,
}) {
  return (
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
            {details.user?.mustChangePassword
              ? " • Password reset pending first login"
              : ""}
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
                Login Email:{" "}
                <strong>{details.user?.email || portalEmail}</strong>
              </p>
              <p className="font-mono text-sm font-bold text-gray-900 select-all">
                {temporaryPassword}
              </p>
            </div>
            <button
              type="button"
              onClick={onCopyTempPassword}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-amber-700">
              Verify customer KYC before enabling NetBanking portal access.
            </p>
            {details.user && details.portalEnabled && (
              <button
                type="button"
                disabled={saving}
                onClick={onTogglePortal}
                className="rounded-md border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
              >
                Disable Portal
              </button>
            )}
          </div>
        ) : (
          <form
            onSubmit={onProvisionPortal}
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
                className="flex-1 rounded-md bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {details.user
                  ? "Issue One-Time Reset"
                  : "Enable & Issue Temp Password"}
              </button>
              {details.user && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={onTogglePortal}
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
  );
}
