import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeftRight,
  Banknote,
  Building,
  ClipboardCheck,
  ClipboardList,
  HandCoins,
  Home,
  LogOut,
  PiggyBank,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
  Wallet,
  ArrowUpFromLine,
  X,
} from "lucide-react";
import { NAV_GROUPS, navigation } from "../../config/navigation";
import usePermission from "../../hooks/usePermission";
import api from "../../lib/api";
import BrandMark from "../common/BrandMark";

const ITEM_ICONS = {
  home: Home,
  users: Users,
  members: UserCheck,
  wallet: Wallet,
  transactions: ArrowLeftRight,
  approvals: ClipboardCheck,
  deposits: Banknote,
  withdrawals: ArrowUpFromLine,
  daily_collections: ClipboardList,
  term_deposits: PiggyBank,
  loans: HandCoins,
  employees: UserCog,
  branches: Building,
  audit: ShieldCheck,
  settings: Settings,
};

export default function Sidebar({
  user,
  onLogout,
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
}) {
  const { can } = usePermission();
  const location = useLocation();
  const [pendingCollectionsCount, setPendingCollectionsCount] = useState(0);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);

  const canViewDailyCollections = can("daily_collections.view");
  const canViewPendingApprovals = can([
    "deposits.approve",
    "withdrawals.approve",
    "transfers.approve",
    "loans.approve",
  ]);

  useEffect(() => {
    if (!canViewDailyCollections && !canViewPendingApprovals) return undefined;

    let cancelled = false;
    const fetchBadgeCounts = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const [dcRes, paRes] = await Promise.all([
          canViewDailyCollections
            ? api.get("/daily-collections", {
                params: { status: "pending_approval", page: 1, limit: 1 },
              })
            : Promise.resolve(null),
          canViewPendingApprovals
            ? api.get("/auth/pending-counts")
            : Promise.resolve(null),
        ]);

        if (!cancelled) {
          if (dcRes) {
            const total = Number(dcRes.data?.pagination?.total ?? 0);
            setPendingCollectionsCount(Number.isFinite(total) ? total : 0);
          }
          if (paRes) {
            const total = Number(paRes.data?.data?.total ?? 0);
            setPendingApprovalsCount(Number.isFinite(total) ? total : 0);
          }
        }
      } catch {
        // Keep last known counts on transient errors
      }
    };

    fetchBadgeCounts();
    const intervalId = setInterval(fetchBadgeCounts, 30000);
    window.addEventListener("focus", fetchBadgeCounts);
    window.addEventListener("cbs:daily-collections-updated", fetchBadgeCounts);
    window.addEventListener("cbs:pending-approvals-updated", fetchBadgeCounts);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      window.removeEventListener("focus", fetchBadgeCounts);
      window.removeEventListener(
        "cbs:daily-collections-updated",
        fetchBadgeCounts
      );
      window.removeEventListener(
        "cbs:pending-approvals-updated",
        fetchBadgeCounts
      );
    };
  }, [canViewDailyCollections, canViewPendingApprovals, location.pathname]);

  const visibleItems = navigation.filter((item) => can(item.permission));

  const groups = NAV_GROUPS.map((group) => ({
    group,
    items: visibleItems.filter((item) => item.group === group),
  })).filter((g) => g.items.length > 0);

  const isActive = (path) => {
    if (path === "/dashboard") {
      return (
        location.pathname === "/dashboard" ||
        location.pathname === "/dashboard/"
      );
    }
    return location.pathname.startsWith(path);
  };

  const branchLabel = user?.branchCode
    ? `Branch ${user.branchCode}`
    : ["super_admin", "auditor"].includes(user?.role)
      ? "Head Office"
      : "Unassigned";

  const renderNavContent = (isCollapsed) => (
    <div className="flex h-full flex-col bg-[#0B192C] text-slate-300 select-none">
      {/* Institution Header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-slate-800/80 ${
          isCollapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link
          to="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 min-w-0 hover:opacity-95"
        >
          <BrandMark className="h-8 w-8 rounded-md border-slate-700" />
          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <p className="text-[13px] font-semibold text-white truncate">
                New Utkal Finance
              </p>
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Core Banking System
              </p>
            </div>
          )}
        </Link>

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="Core Banking Navigation"
        className="cbs-scroll flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
      >
        {groups.map(({ group, items }) => (
          <div key={group}>
            {!isCollapsed && (
              <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400/80">
                {group}
              </p>
            )}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = ITEM_ICONS[item.icon] || Home;
                const active = isActive(item.path);
                const badgeCount =
                  item.path === "/dashboard/daily-collections"
                    ? pendingCollectionsCount
                    : item.path === "/dashboard/pending-approvals"
                      ? pendingApprovalsCount
                      : 0;
                const badgeLabel = badgeCount > 99 ? "99+" : String(badgeCount);

                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      onClick={onCloseMobile}
                      title={
                        isCollapsed
                          ? badgeCount > 0
                            ? `${item.title} (${badgeCount} pending)`
                            : item.title
                          : undefined
                      }
                      className={`group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                        isCollapsed ? "justify-center" : ""
                      } ${
                        active
                          ? "bg-[#1B365D] text-white"
                          : "text-slate-300 hover:bg-[#132642] hover:text-white"
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-blue-400" />
                      )}
                      <Icon
                        size={16}
                        className={`shrink-0 ${
                          active
                            ? "text-blue-300"
                            : "text-slate-400 group-hover:text-slate-200"
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="truncate flex-1">{item.title}</span>
                      )}
                      {badgeCount > 0 && !isCollapsed && (
                        <span
                          aria-label={`${badgeCount} pending collections`}
                          className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-amber-400/35 bg-amber-500/20 px-1.5 text-[11px] font-semibold text-amber-300 tabular-nums"
                        >
                          {badgeLabel}
                        </span>
                      )}
                      {badgeCount > 0 && isCollapsed && (
                        <span
                          aria-label={`${badgeCount} pending collections`}
                          className="absolute top-1 right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-[#0B192C] tabular-nums"
                        >
                          {badgeLabel}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Operational Scope & Logout Footer */}
      <div className="shrink-0 border-t border-slate-800/80 p-2.5">
        {!isCollapsed && (
          <div className="px-2 pb-2.5 mb-2 border-b border-slate-800/70 text-[11px] text-slate-400">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-slate-300">
                {branchLabel}
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 uppercase">
                CBS
              </span>
            </div>
            <p className="mt-0.5 capitalize text-slate-500 truncate">
              {user?.role ? user.role.replaceAll("_", " ") : "Staff Session"}
            </p>
          </div>
        )}

        {onLogout && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onLogout();
            }}
            title={isCollapsed ? "Logout" : undefined}
            aria-label="Logout"
            className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-red-500/10 hover:text-red-300 transition-colors ${
              isCollapsed ? "justify-center" : ""
            }`}
          >
            <LogOut size={16} className="shrink-0" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-800 transition-all duration-200 ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
