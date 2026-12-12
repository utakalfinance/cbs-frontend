import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import { navigation } from "../../config/navigation";
import usePermission from "../../hooks/usePermission";

const BUSINESS_DATE_LABEL = new Date().toLocaleDateString("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export default function BankHeader({
  user,
  onLogout,
  sidebarCollapsed = false,
  onToggleSidebar,
  onOpenMobileMenu,
}) {
  const { can } = usePermission();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  const currentNav = navigation.find((item) =>
    item.path === "/dashboard"
      ? location.pathname === "/dashboard" || location.pathname === "/dashboard/"
      : location.pathname.startsWith(item.path)
  );

  const canApprove = can([
    "deposits.approve",
    "withdrawals.approve",
    "transfers.approve",
  ]);
  const roleLabel = user?.role ? user.role.replaceAll("_", " ") : "Staff";
  const branchBadge = user?.branchCode
    ? `Branch: ${user.branchCode}`
    : ["super_admin", "auditor"].includes(user?.role)
      ? "HO • All Branches"
      : "Unassigned Branch";

  return (
    <>
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 shrink-0">
        <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <Menu size={17} />
            </button>

            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:inline-flex rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={16} />
              ) : (
                <PanelLeftClose size={16} />
              )}
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0 truncate">
              <span className="hidden sm:inline font-medium text-slate-400">
                {currentNav?.group || "Operations"}
              </span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-slate-800 truncate">
                {currentNav?.title || "Home"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {canApprove && location.pathname !== "/dashboard/pending-approvals" && (
              <Link
                to="/dashboard/pending-approvals"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100/70 transition-colors"
              >
                <ClipboardCheck size={13} />
                <span>Checker Queue</span>
              </Link>
            )}

            <div className="hidden md:flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              <Building2 size={13} className="text-blue-900" />
              <span>{branchBadge}</span>
            </div>

            <div className="hidden xl:flex items-center gap-1.5 border-l border-slate-200 pl-2.5 text-xs text-slate-500 tabular-nums">
              <CalendarDays size={13} />
              <span>{BUSINESS_DATE_LABEL}</span>
            </div>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1 hover:bg-slate-50 transition-colors"
                aria-label="Open user menu"
              >
                <div className="w-6 h-6 rounded bg-[#0B192C] text-white flex items-center justify-center text-[11px] font-semibold">
                  {(user?.name || "U").charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-900 max-w-32 truncate">
                    {user?.name || "User"}
                  </p>
                  <p className="text-[10px] text-slate-500 capitalize">
                    {roleLabel}
                  </p>
                </div>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-11 z-50 w-60 rounded-lg border border-slate-200 bg-white shadow-lg p-1.5">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {user?.name || "Staff Member"}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {user?.email || "-"}
                    </p>
                    <p className="mt-1.5 inline-block rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-900 capitalize">
                      {roleLabel} • {user?.employeeId || "N/A"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setProfileOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md hover:bg-slate-50 text-xs font-medium text-slate-700"
                  >
                    <UserRound size={14} /> My Profile
                  </button>

                  {can("settings.view") && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate("/dashboard/settings");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md hover:bg-slate-50 text-xs font-medium text-slate-700"
                    >
                      <Settings size={14} /> System Settings
                    </button>
                  )}

                  <div className="border-t border-slate-100 my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md hover:bg-red-50 text-red-700 text-xs font-medium"
                  >
                    <LogOut size={14} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Staff Profile
              </h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2.5 text-[13px]">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Full Name</span>
                <span className="font-medium text-slate-900">
                  {user?.name || "-"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-slate-900">
                  {user?.email || "-"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Employee ID</span>
                <span className="font-mono font-medium text-slate-900">
                  {user?.employeeId || "-"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Branch Scope</span>
                <span className="font-medium text-slate-900">{branchBadge}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Role</span>
                <span className="font-medium capitalize text-blue-900">
                  {roleLabel}
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-md border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
