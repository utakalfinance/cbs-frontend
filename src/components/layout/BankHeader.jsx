import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  LogOut,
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

export default function BankHeader({ user, onLogout }) {
  const { can } = usePermission();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const currentNav = navigation.find((item) =>
    item.path === "/dashboard"
      ? location.pathname === "/dashboard" || location.pathname === "/dashboard/"
      : location.pathname.startsWith(item.path)
  );

  const roleLabel = user?.role ? user.role.replaceAll("_", " ") : "Staff";
  const branchBadge = user?.branchCode
    ? `Branch: ${user.branchCode}`
    : ["super_admin", "auditor"].includes(user?.role)
      ? "HO • All Branches"
      : "Unassigned Branch";

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              to="/dashboard"
              className="flex items-center gap-2.5 hover:opacity-90 shrink-0"
            >
              <div className="w-9 h-9 rounded-lg bg-blue-900 text-white flex items-center justify-center font-bold text-sm">
                UF
              </div>
              <div className="leading-tight">
                <p className="font-bold text-sm md:text-base text-gray-900">
                  Utkal Finance
                </p>
                <p className="text-[11px] text-gray-500 hidden sm:block">
                  Core Banking System
                </p>
              </div>
            </Link>

            {currentNav && currentNav.path !== "/dashboard" && (
              <div className="hidden md:flex items-center gap-2 border-l border-gray-200 pl-4 text-xs text-gray-500 truncate">
                <span>{currentNav.group}</span>
                <span>/</span>
                <span className="font-semibold text-gray-800">
                  {currentNav.title}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              <Building2 size={13} className="text-blue-900" />
              <span>{branchBadge}</span>
            </div>

            <div className="hidden lg:flex items-center gap-1.5 text-xs text-gray-500">
              <CalendarDays size={14} />
              <span>{BUSINESS_DATE_LABEL}</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 hover:bg-gray-100"
                aria-label="Open user menu"
              >
                <div className="w-7 h-7 rounded-full bg-blue-900 text-white flex items-center justify-center text-xs font-semibold">
                  {(user?.name || "U").charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-gray-900 max-w-32 truncate">
                    {user?.name || "User"}
                  </p>
                  <p className="text-[11px] text-gray-500 capitalize">
                    {roleLabel}
                  </p>
                </div>
                <ChevronDown size={15} className="text-gray-500" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-12 z-50 w-60 bg-white border border-gray-200 rounded-xl shadow-lg p-2">
                  <div className="px-3 py-2 border-b border-gray-100 mb-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {user?.name || "Staff Member"}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user?.email || "-"}
                    </p>
                    <p className="mt-1 inline-block rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-800 capitalize">
                      {roleLabel} • {user?.employeeId || "N/A"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setProfileOpen(true);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 text-sm text-gray-700"
                  >
                    <UserRound size={16} /> My Profile
                  </button>

                  {can("settings.view") && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate("/dashboard/settings");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 text-sm text-gray-700"
                    >
                      <Settings size={16} /> System Settings
                    </button>
                  )}

                  <div className="border-t border-gray-100 my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-50 text-red-600 text-sm"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-semibold text-gray-900">
                Staff Profile
              </h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-gray-500">Full Name</span>
                <span className="font-medium text-gray-900">
                  {user?.name || "-"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-gray-500">Email</span>
                <span className="font-medium text-gray-900">
                  {user?.email || "-"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-gray-500">Employee ID</span>
                <span className="font-mono font-medium text-gray-900">
                  {user?.employeeId || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Role</span>
                <span className="font-medium capitalize text-blue-900">
                  {roleLabel}
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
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
