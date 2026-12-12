import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  ChevronRight,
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
      setMessage(data.message || "Password updated successfully.");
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
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-[#0F2942] text-white flex items-center justify-center font-bold text-xs tracking-wide">
              UF
            </div>
            <div className="leading-tight">
              <p className="font-semibold text-sm text-slate-900">
                Utkal Finance
              </p>
              <p className="text-[11px] text-slate-500">Personal NetBanking</p>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-4 text-xs">
            {lastLoginValue && (
              <span className="hidden lg:inline text-slate-500">
                Last login: {formatDateTime(lastLoginValue)}
              </span>
            )}

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              title="Refresh account data"
              className="rounded border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-slate-700 font-medium">
              <UserRound size={14} className="text-[#0F2942]" />
              <span>{overview?.customer?.fullName || user?.name}</span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 rounded border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition"
            >
              <LogOut size={13} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Underline Tabs */}
      <nav className="lg:hidden bg-white border-b border-slate-200 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium transition ${
                  active
                    ? "border-[#0F2942] text-[#0F2942] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon size={14} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-6 flex gap-6">
        {/* Desktop Institutional Left Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col gap-4">
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
              <p className="text-xs font-medium text-slate-500">Signed in as</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                {overview?.customer?.fullName || user?.name}
              </p>
              {overview?.customer?.customerCode && (
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  CIF {overview.customer.customerCode}
                </p>
              )}
              {isAssociate && (
                <span className="mt-1.5 inline-block rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-900">
                  Associate Member
                  {user?.associateMemberId ? ` • ${user.associateMemberId}` : ""}
                </span>
              )}
            </div>

            <nav className="p-2 space-y-0.5">
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`w-full flex items-center justify-between rounded-md px-3 py-2.5 text-xs font-medium transition ${
                      active
                        ? "bg-[#0F2942] text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={15} />
                      {label}
                    </span>
                    {active && <ChevronRight size={14} />}
                  </button>
                );
              })}
            </nav>
          </div>

          {homeBranch && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2 text-xs">
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Building2 size={14} className="text-[#0F2942]" />
                Home Branch
              </p>
              <p className="text-slate-700 font-medium">
                {homeBranch.branchName}
              </p>
              {homeBranch.ifscCode && (
                <div className="flex items-center justify-between text-slate-500">
                  <span>IFSC</span>
                  <span className="font-mono font-semibold text-slate-800 flex items-center gap-1">
                    {homeBranch.ifscCode}
                    <CopyButton value={homeBranch.ifscCode} />
                  </span>
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 min-w-0 space-y-5">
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
                  onError={setError}
                />
              )}

              {activeTab === "products" && (
                <PortalProductsTab termDeposits={termDeposits} loans={loans} />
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

      <footer className="px-4 md:px-6 py-3 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
        © {currentYear} Utkal Finance NetBanking. All rights reserved.
      </footer>
    </div>
  );
}
