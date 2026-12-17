import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  ClipboardList,
  CreditCard,
  Home,
  LogOut,
  PiggyBank,
  RefreshCw,
  UserRound,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import BrandMark from "../../components/common/BrandMark";
import DailyCollections from "../DailyCollections";
import PortalOverviewTab from "./components/PortalOverviewTab";
import PortalProductsTab from "./components/PortalProductsTab";
import PortalProfileTab from "./components/PortalProfileTab";
import { CopyButton, ForcePasswordBanner } from "./components/PortalShared";
import PortalStatementsTab from "./components/PortalStatementsTab";
import {
  buildRecentActivity,
  buildUpcomingDues,
  formatDateTime,
} from "./components/portalUtils";

const BASE_TABS = [
  { id: "overview", label: "Account Summary", icon: Home },
  { id: "accounts", label: "Passbook & Statements", icon: CreditCard },
  // Transfers & Beneficiaries disabled while transfer module is commented out
  { id: "products", label: "Deposits & Loans", icon: PiggyBank },
  { id: "profile", label: "Profile & Security", icon: UserRound },
];

const fetchPortalBundle = async () => {
  const [ovRes, tdRes, loanRes] = await Promise.all([
    api.get("/portal/overview"),
    api.get("/portal/term-deposits"),
    api.get("/portal/loans"),
  ]);

  return {
    ovData: ovRes.data.data,
    tdData: tdRes.data.data || { fixedDeposits: [], recurringDeposits: [] },
    loansData: loanRes.data.data || [],
  };
};

export default function CustomerPortal() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const isAssociate = Boolean(user?.isAssociate || user?.role === "associate");
  const TABS = useMemo(() => {
    if (!isAssociate) return BASE_TABS;
    return [
      ...BASE_TABS.slice(0, 3),
      { id: "collections", label: "Daily Collections", icon: ClipboardList },
      BASE_TABS[3],
    ];
  }, [isAssociate]);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdSaving, setPwdSaving] = useState(false);

  const [nowTimestamp] = useState(() => Date.now());
  const [currentYear] = useState(() => new Date().getFullYear());
  const [revealedAccounts, setRevealedAccounts] = useState({});
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [termDeposits, setTermDeposits] = useState({
    fixedDeposits: [],
    recurringDeposits: [],
  });
  const [loans, setLoans] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const applyPortalBundle = useCallback(({ ovData, tdData, loansData }) => {
    setOverview(ovData);
    setTermDeposits(tdData);
    setLoans(loansData);

    const firstAcc = ovData?.accounts?.[0]?._id || "";
    setSelectedAccountId((prev) => prev || firstAcc);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const bundle = await fetchPortalBundle();
        if (!cancelled) {
          applyPortalBundle(bundle);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load customer portal");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyPortalBundle]);

  const handleManualRefresh = async () => {
    try {
      setRefreshing(true);
      setError("");
      const bundle = await fetchPortalBundle();
      applyPortalBundle(bundle);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load customer portal");
    } finally {
      setRefreshing(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    try {
      setPwdSaving(true);
      const { data } = await api.post("/auth/change-password", {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      if (data?.user) setUser(data.user);
      setPwdForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      const msg = data.message || "Password updated successfully.";
      setMessage(msg);
      toast.success(msg);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update password.");
    } finally {
      setPwdSaving(false);
    }
  };

  const accounts = overview?.accounts || [];
  const operativeAccounts = accounts.filter((a) =>
    ["savings", "current"].includes(a.accountType)
  );
  const termDepositAccounts = accounts.filter((a) =>
    ["fixed_deposit", "recurring_deposit"].includes(a.accountType)
  );
  const primaryAccount = operativeAccounts[0] || null;

  const toggleAccountMask = (accId) => {
    setRevealedAccounts((prev) => ({ ...prev, [accId]: !prev[accId] }));
  };

  const recentActivity = useMemo(
    () => buildRecentActivity(overview),
    [overview]
  );

  const upcomingDues = useMemo(
    () => buildUpcomingDues({ loans, termDeposits, nowTimestamp }),
    [loans, termDeposits, nowTimestamp]
  );

  const homeBranch =
    overview?.customer?.homeBranch || primaryAccount?.branch || null;
  const lastLoginValue = overview?.security?.lastLogin || user?.lastLogin;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      {/* Slim Institutional Top Bar */}
      <header className="print:hidden sticky top-0 z-30 h-14 bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark className="h-9 w-9 rounded-lg shrink-0" />
            <div className="leading-tight min-w-0">
              <p className="font-semibold text-sm text-slate-900 truncate">
                New Utkal Finance Ltd.
              </p>
              <p className="text-[11px] text-slate-500">Personal NetBanking</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 md:gap-3.5 text-xs">
            {lastLoginValue && (
              <span className="hidden xl:inline text-slate-500 whitespace-nowrap">
                Last login: {formatDateTime(lastLoginValue)}
              </span>
            )}

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              title="Refresh account data"
              className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            <div className="hidden sm:flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="text-right leading-tight">
                <p className="font-medium text-slate-800 whitespace-nowrap">
                  {overview?.customer?.fullName || user?.name}
                </p>
                <p className="font-mono text-[10px] text-slate-500 whitespace-nowrap">
                  {overview?.customer?.customerCode
                    ? `CIF ${overview.customer.customerCode}`
                    : ""}
                  {isAssociate && user?.associateMemberId
                    ? ` • Associate ${user.associateMemberId}`
                    : isAssociate
                      ? " • Associate"
                      : ""}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors whitespace-nowrap"
            >
              <LogOut size={13} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Dark Navy NetBanking Primary Navigation Bar */}
      <nav
        aria-label="Customer Portal Navigation"
        className="print:hidden sticky top-14 z-20 bg-[#0B192C] text-slate-300 border-b border-slate-800"
      >
        <div className="max-w-[1360px] mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 overflow-x-auto cbs-scroll">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "border-white bg-white/10 text-white font-semibold"
                      : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={14} className={active ? "text-white" : "text-slate-400"} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {homeBranch && (
            <div className="hidden lg:flex items-center gap-3 shrink-0 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Building2 size={13} className="text-slate-400" />
                <span className="text-slate-400">Branch:</span>
                <span className="font-medium text-white">
                  {homeBranch.branchName}
                </span>
              </span>
              {homeBranch.ifscCode && (
                <span className="inline-flex items-center gap-1 border-l border-slate-700 pl-3 font-mono text-slate-200">
                  <span className="font-sans text-slate-400">IFSC</span>
                  <span>{homeBranch.ifscCode}</span>
                  <CopyButton
                    value={homeBranch.ifscCode}
                    label="Copy IFSC"
                    compact
                  />
                </span>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* Main Content Workspace */}
      <div className="flex-1 max-w-[1360px] w-full mx-auto px-4 md:px-6 py-5">
        <main className="min-w-0 space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {message}
            </div>
          )}

          {user?.mustChangePassword && (
            <ForcePasswordBanner
              pwdForm={pwdForm}
              setPwdForm={setPwdForm}
              pwdError={error}
              pwdSaving={pwdSaving}
              onSubmit={handleChangePassword}
            />
          )}

          {loading && !overview ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading your account summary...
            </div>
          ) : (
            <>
              {activeTab === "overview" && overview && (
                <PortalOverviewTab
                  overview={overview}
                  operativeAccounts={operativeAccounts}
                  termDepositAccounts={termDepositAccounts}
                  revealedAccounts={revealedAccounts}
                  onToggleAccountMask={toggleAccountMask}
                  recentActivity={recentActivity}
                  upcomingDues={upcomingDues}
                  onSelectAccountStatement={(accId) => {
                    setSelectedAccountId(accId);
                    setActiveTab("accounts");
                  }}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === "accounts" && (
                <PortalStatementsTab
                  accounts={accounts}
                  selectedAccountId={selectedAccountId}
                  onSelectAccountId={setSelectedAccountId}
                  customer={overview?.customer}
                  refreshTick={refreshTick}
                  onError={setError}
                />
              )}

              {activeTab === "products" && (
                <PortalProductsTab
                  termDeposits={termDeposits}
                  loans={loans}
                  onError={setError}
                />
              )}

              {activeTab === "profile" && overview?.customer && (
                <PortalProfileTab
                  overview={overview}
                  user={user}
                  homeBranch={homeBranch}
                  lastLoginValue={lastLoginValue}
                  pwdForm={pwdForm}
                  setPwdForm={setPwdForm}
                  pwdSaving={pwdSaving}
                  onChangePassword={handleChangePassword}
                />
              )}

              {activeTab === "collections" && isAssociate && (
                <DailyCollections embeddedInPortal />
              )}
            </>
          )}
        </main>
      </div>

      <footer className="print:hidden px-4 md:px-6 py-3 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
        © {currentYear} New Utkal Finance Ltd. NetBanking. All rights reserved.
      </footer>
    </div>
  );
}
