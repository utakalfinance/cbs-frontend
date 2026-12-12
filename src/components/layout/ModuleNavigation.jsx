import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Users,
  UserCheck,
  Wallet,
  ArrowLeftRight,
  ClipboardCheck,
  Banknote,
  ArrowUpFromLine,
  ClipboardList,
  Send,
  PiggyBank,
  HandCoins,
  BookOpen,
  UserCog,
  Building,
  FileText,
  ShieldCheck,
  Settings,
  Layers,
} from "lucide-react";
import { NAV_GROUPS, navigation } from "../../config/navigation";
import usePermission from "../../hooks/usePermission";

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
  transfers: Send,
  term_deposits: PiggyBank,
  loans: HandCoins,
  gl: BookOpen,
  employees: UserCog,
  branches: Building,
  reports: FileText,
  audit: ShieldCheck,
  settings: Settings,
};

const GROUP_ICONS = {
  Home: Home,
  "Customers & Accounts": Users,
  "Teller & Payments": ArrowLeftRight,
  "Deposits & Loans": PiggyBank,
  "Accounting & Reports": BookOpen,
  Administration: ShieldCheck,
};

export default function ModuleNavigation() {
  const { can } = usePermission();
  const location = useLocation();
  const navigate = useNavigate();

  const visibleItems = navigation.filter((item) => can(item.permission));

  const isRouteActive = (path) => {
    if (path === "/dashboard") {
      return (
        location.pathname === "/dashboard" || location.pathname === "/dashboard/"
      );
    }
    return location.pathname.startsWith(path);
  };

  const activeItem =
    visibleItems.find((item) => item.path !== "/dashboard" && isRouteActive(item.path)) ||
    visibleItems.find((item) => isRouteActive(item.path)) ||
    visibleItems[0];

  const activeGroup = activeItem?.group || "Home";

  const visibleGroups = NAV_GROUPS.map((groupName) => ({
    name: groupName,
    icon: GROUP_ICONS[groupName] || Layers,
    items: visibleItems.filter((item) => item.group === groupName),
  })).filter((g) => g.items.length > 0);

  const subItems =
    visibleGroups.find((g) => g.name === activeGroup)?.items || [];

  return (
    <nav className="bg-white border-b border-gray-200">
      {/* Tier 1: Compact 6-Group Primary Category Bar */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-1.5 py-2.5">
          {visibleGroups.map(({ name, icon: Icon, items }) => {
            const isActive = activeGroup === name;
            const targetPath = items[0]?.path || "/dashboard";
            return (
              <button
                key={name}
                type="button"
                onClick={() => navigate(targetPath)}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${isActive
                  ? "bg-blue-900 text-white shadow-xs"
                  : "text-gray-700 hover:bg-blue-50 hover:text-blue-900"
                  }`}
              >
                <Icon size={16} />
                <span>{name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tier 2: Active Group Sub-Navigation Strip (only when group has > 1 item) */}
      {subItems.length > 1 && (
        <div className="bg-slate-50 border-t border-gray-200/80">
          <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 flex flex-wrap items-center gap-x-1">
            {subItems.map((item) => {
              const Icon = ITEM_ICONS[item.icon] || Home;
              const active = isRouteActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs sm:text-[13px] transition-colors ${active
                    ? "border-blue-900 text-blue-900 font-semibold"
                    : "border-transparent text-gray-500 font-medium hover:border-gray-300 hover:text-gray-900"
                    }`}
                >
                  <Icon
                    size={14}
                    className={active ? "text-blue-900" : "text-gray-400"}
                  />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
