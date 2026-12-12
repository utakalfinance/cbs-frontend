import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Home,
  KeyRound,
  LogOut,
  PiggyBank,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import DailyCollections from "../DailyCollections";

const formatINR = (rupees = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(rupees) || 0);

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

const maskAccountNumber = (accountNumber = "") => {
  const clean = String(accountNumber).trim();
  if (clean.length <= 4) return clean || "-";
  return `•••• ${clean.slice(-4)}`;
};

const pluralize = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;

const STATUS_BADGES = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  posted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  applied: "bg-amber-50 text-amber-800 border-amber-200",
  pending_clearing: "bg-amber-50 text-amber-800 border-amber-200",
  matured: "bg-sky-50 text-sky-700 border-sky-200",
  disbursed: "bg-sky-50 text-sky-700 border-sky-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  missed: "bg-rose-50 text-rose-700 border-rose-200",
  overdue: "bg-rose-50 text-rose-700 border-rose-200",
  frozen: "bg-rose-50 text-rose-700 border-rose-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
  inactive: "bg-slate-100 text-slate-600 border-slate-200",
  premature_closed: "bg-amber-50 text-amber-800 border-amber-200",
  renewed: "bg-slate-100 text-slate-700 border-slate-200",
};

function StatusBadge({ status }) {
  const key = String(status || "").toLowerCase();
  const label = status ? String(status).replaceAll("_", " ") : "-";
  const cls =
    STATUS_BADGES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}
    >
      {label}
    </span>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      className="inline-flex items-center rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
    >
      {copied ? (
        <Check size={13} className="text-emerald-600" />
      ) : (
        <Copy size={13} />
      )}
    </button>
  );
}

const BASE_TABS = [
  { id: "overview", label: "Account Summary", icon: Home },
  { id: "accounts", label: "Passbook & Statements", icon: CreditCard },
  // Transfers & Beneficiaries disabled while transfer module is commented out
  { id: "products", label: "Deposits & Loans", icon: PiggyBank },
  { id: "profile", label: "Profile & Security", icon: UserRound },
];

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
  const [statement, setStatement] = useState(null);
  const [stmtSearch, setStmtSearch] = useState("");
  const [stmtEntryType, setStmtEntryType] = useState("");
  const [stmtFromDate, setStmtFromDate] = useState("");
  const [stmtToDate, setStmtToDate] = useState("");
  const [termDeposits, setTermDeposits] = useState({
    fixedDeposits: [],
    recurringDeposits: [],
  });
  const [loans, setLoans] = useState([]);
  const [expandedRdId, setExpandedRdId] = useState(null);
  const [expandedLoanId, setExpandedLoanId] = useState(null);
  const [showRejectedLoans, setShowRejectedLoans] = useState(true);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPortalData = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");
      const [ovRes, tdRes, loanRes] = await Promise.all([
        api.get("/portal/overview"),
        api.get("/portal/term-deposits"),
        api.get("/portal/loans"),
      ]);

      const ovData = ovRes.data.data;
      setOverview(ovData);
      setTermDeposits(
        tdRes.data.data || { fixedDeposits: [], recurringDeposits: [] }
      );
      setLoans(loanRes.data.data || []);

      const fetchedAccounts = ovData?.accounts || [];
      const firstAcc = fetchedAccounts[0]?._id || "";
      setSelectedAccountId((prev) => prev || firstAcc);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load customer portal");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  const loadStatement = useCallback(async (accId) => {
    if (!accId) return;
    try {
      const { data } = await api.get(`/portal/accounts/${accId}/statement`);
      setStatement(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load account statement"
      );
    }
  }, []);

  useEffect(() => {
    if (activeTab === "accounts" && selectedAccountId) {
      loadStatement(selectedAccountId);
    }
  }, [activeTab, selectedAccountId, loadStatement]);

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

  const recentActivity = useMemo(() => {
    const ownedIds = new Set(
      (overview?.accounts || []).map((a) => String(a._id))
    );
    const postedTransactions = overview?.recentTransactions || [];
    const portalTransfers = overview?.recentTransfers || [];
    const postedTxIds = new Set(
      postedTransactions
        .map((e) => e.transaction?._id || e.transaction)
        .filter(Boolean)
        .map(String)
    );

    const ledgerItems = postedTransactions.map((entry) => ({
      id: `ledger-${entry._id}`,
      isCredit: entry.entryType === "credit",
      title:
        entry.transaction?.description ||
        entry.transaction?.transactionType?.replaceAll("_", " ") ||
        "Account Transaction",
      accountNumber: entry.account?.accountNumber || "-",
      reference: entry.transaction?.referenceNumber || "-",
      status: "posted",
      date: entry.postedAt || entry.createdAt,
      amount: entry.amount ?? (entry.amountPaise || 0) / 100,
    }));

    const unpostedTransfers = portalTransfers
      .filter((t) => !(t.transaction && postedTxIds.has(String(t.transaction))))
      .map((t) => {
        const isCredit =
          t.toAccount &&
          ownedIds.has(String(t.toAccount._id || t.toAccount)) &&
          !(
            t.fromAccount &&
            ownedIds.has(String(t.fromAccount._id || t.fromAccount))
          );
        const counterparty = isCredit
          ? `Transfer from ${t.fromAccount?.accountNumber || "Account"}`
          : t.beneficiary?.beneficiaryName ||
            t.externalRecipient?.name ||
            t.toAccount?.accountNumber ||
            t.externalRecipient?.accountNumber ||
            t.externalRecipient?.upiId ||
            "Transfer";
        return {
          id: `trf-${t._id}`,
          isCredit,
          title: `${String(t.paymentRail || "transfer").toUpperCase()} • ${counterparty}`,
          accountNumber: isCredit
            ? t.toAccount?.accountNumber || "-"
            : t.fromAccount?.accountNumber || "-",
          reference: t.transferReference || "-",
          status: t.status || "pending",
          date: t.createdAt,
          amount: (t.amountPaise || 0) / 100,
        };
      });

    return [...unpostedTransfers, ...ledgerItems]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [overview]);

  const upcomingDues = useMemo(() => {
    const items = [];

    // Next unpaid Loan EMI
    loans
      .filter((l) => l.status === "disbursed" && Array.isArray(l.emiSchedule))
      .forEach((loan) => {
        const nextEmi = loan.emiSchedule.find((i) => i.status !== "paid");
        if (nextEmi) {
          items.push({
            id: `loan-${loan._id}-${nextEmi.installmentNumber}`,
            kind: "Loan EMI",
            title: `${loan.loanNumber} • EMI #${nextEmi.installmentNumber}`,
            dueDate: nextEmi.dueDate,
            amount: (nextEmi.emiPaise || loan.emiPaise || 0) / 100,
            overdue: new Date(nextEmi.dueDate).getTime() < nowTimestamp,
          });
        }
      });

    // Next unpaid RD installment
    (termDeposits.recurringDeposits || [])
      .filter((rd) => rd.status === "active" && Array.isArray(rd.installments))
      .forEach((rd) => {
        const nextInst = rd.installments.find((i) => i.status !== "paid");
        if (nextInst) {
          items.push({
            id: `rd-${rd._id}-${nextInst.installmentNumber}`,
            kind: "RD Installment",
            title: `${rd.rdNumber} • Installment #${nextInst.installmentNumber}`,
            dueDate: nextInst.dueDate,
            amount: (nextInst.amountPaise || rd.monthlyInstallmentPaise || 0) / 100,
            overdue:
              nextInst.status === "missed" ||
              new Date(nextInst.dueDate).getTime() < nowTimestamp,
          });
        }
      });

    // Nearest active FD maturity
    (termDeposits.fixedDeposits || [])
      .filter((fd) => fd.status === "active" && fd.maturityDate)
      .forEach((fd) => {
        items.push({
          id: `fd-${fd._id}`,
          kind: "FD Maturity",
          title: `${fd.fdNumber} • ${fd.interestRate}% p.a.`,
          dueDate: fd.maturityDate,
          amount: (fd.maturityAmountPaise || 0) / 100,
          overdue: false,
        });
      });

    return items
      .sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      )
      .slice(0, 5);
  }, [loans, termDeposits, nowTimestamp]);

  const filteredStatementEntries = useMemo(() => {
    const raw = statement?.entries || [];
    const q = stmtSearch.trim().toLowerCase();
    const fromMs = stmtFromDate
      ? new Date(`${stmtFromDate}T00:00:00`).getTime()
      : null;
    const toMs = stmtToDate
      ? new Date(`${stmtToDate}T23:59:59.999`).getTime()
      : null;

    return raw.filter((entry) => {
      if (stmtEntryType && entry.entryType !== stmtEntryType) return false;
      const entryDateMs = new Date(entry.postedAt || entry.createdAt).getTime();
      if (fromMs !== null && entryDateMs < fromMs) return false;
      if (toMs !== null && entryDateMs > toMs) return false;
      if (q) {
        const ref = String(
          entry.transaction?.referenceNumber || ""
        ).toLowerCase();
        const desc = String(
          entry.transaction?.description ||
            entry.transaction?.transactionType ||
            ""
        ).toLowerCase();
        if (!ref.includes(q) && !desc.includes(q)) return false;
      }
      return true;
    });
  }, [statement, stmtSearch, stmtEntryType, stmtFromDate, stmtToDate]);

  const handleDownloadStatementCsv = () => {
    if (!statement?.account) return;
    const escapeCsv = (val) => `"${String(val ?? "").replaceAll('"', '""')}"`;
    const header = [
      "Date",
      "Reference",
      "Description",
      "Entry Type",
      "Amount (INR)",
      "Running Balance (INR)",
    ];
    const csvRows = filteredStatementEntries.map((entry) => [
      new Date(entry.postedAt || entry.createdAt).toLocaleString("en-IN"),
      entry.transaction?.referenceNumber || "-",
      entry.transaction?.description ||
        entry.transaction?.transactionType ||
        "-",
      entry.entryType,
      `${entry.entryType === "credit" ? "+" : "-"}${Number(
        entry.amount || 0
      ).toFixed(2)}`,
      Number(entry.runningBalance ?? 0).toFixed(2),
    ]);
    const csvContent = [header, ...csvRows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `statement-${statement.account.accountNumber}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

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
              onClick={() => loadPortalData(true)}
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
                  Associate Member{user?.associateMemberId ? ` • ${user.associateMemberId}` : ""}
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
            <form
              onSubmit={handleChangePassword}
              className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-3"
            >
              <div>
                <h2 className="text-sm font-semibold text-amber-900">
                  Action Required: Change Your Temporary Password
                </h2>
                <p className="text-xs text-amber-800">
                  Please set a personal strong password (8+ chars, uppercase,
                  lowercase, number, special char) to secure your NetBanking
                  account.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  placeholder="Temporary password"
                  className="rounded border border-amber-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  placeholder="New strong password"
                  className="rounded border border-amber-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.confirmPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({
                      ...p,
                      confirmPassword: e.target.value,
                    }))
                  }
                  placeholder="Confirm new password"
                  className="rounded border border-amber-300 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={pwdSaving}
                  className="rounded bg-[#0F2942] px-4 py-2 text-xs font-medium text-white hover:bg-[#17395B] disabled:opacity-50"
                >
                  {pwdSaving ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          )}

          {loading && !overview ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading your account summary...
            </div>
          ) : (
            <>
              {activeTab === "overview" && overview && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h1 className="text-lg font-semibold text-slate-900">
                        Account Summary
                      </h1>
                      <p className="text-xs text-slate-500">
                        Consolidated overview of your operative accounts,
                        deposits, and loans.
                      </p>
                    </div>
                  </div>

                  {overview.customer?.kycStatus &&
                    overview.customer.kycStatus !== "verified" && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <strong className="font-semibold">
                            {overview.customer.kycStatus === "rejected"
                              ? "KYC Verification Rejected"
                              : "KYC Verification Pending"}
                          </strong>
                          <p className="text-xs text-amber-800 mt-0.5">
                            {overview.customer.membershipStatus === "active"
                              ? `Your membership (${overview.customer.membershipId || "₹200 Paid"}) is active. `
                              : ""}
                            Savings Accounts, FD, RD, and Loans will be enabled after branch staff verifies your KYC documents.
                          </p>
                        </div>
                        <StatusBadge status={overview.customer.kycStatus} />
                      </div>
                    )}

                  {/* Consolidated Relationship Strip (Single Source of Truth) */}
                  <div className="rounded-lg border border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                    <div className="p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Operative Balance
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-[#0F2942]">
                        {formatINR(overview.summary?.totalBalance)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {pluralize(
                          overview.summary?.operativeAccountCount ??
                            operativeAccounts.length,
                          "operative account"
                        )}
                      </p>
                    </div>

                    <div className="p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Term Deposits (FD &amp; RD)
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                        {formatINR(
                          overview.summary?.totalTermDeposit ??
                            overview.summary?.totalFdPrincipal
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {pluralize(overview.summary?.activeFdCount || 0, "FD")} •{" "}
                        {pluralize(overview.summary?.activeRdCount || 0, "RD")}
                      </p>
                    </div>

                    <div className="p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Loan Outstanding
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-amber-700">
                        {formatINR(overview.summary?.totalLoanOutstanding)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {pluralize(
                          overview.summary?.activeLoanCount || 0,
                          "active loan"
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Asymmetric 2-Column Banking Grid */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    {/* Left Column: Accounts + Recent Transactions */}
                    <div className="xl:col-span-8 space-y-5">
                      {/* Operative Accounts Table */}
                      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                          <h2 className="text-sm font-semibold text-slate-900">
                            Operative Accounts
                          </h2>
                          <span className="text-xs text-slate-500">
                            Savings &amp; Current
                          </span>
                        </div>

                        {operativeAccounts.length === 0 ? (
                          <p className="p-5 text-sm text-slate-500">
                            No savings or current accounts linked to your
                            profile.
                          </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                                <tr>
                                  <th className="px-4 py-2.5">Account</th>
                                  <th className="px-4 py-2.5">Status</th>
                                  <th className="px-4 py-2.5 text-right">
                                    Withdrawable
                                  </th>
                                  <th className="px-4 py-2.5 text-right">
                                    Available Balance
                                  </th>
                                  <th className="px-4 py-2.5 text-right">
                                    Statement
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {operativeAccounts.map((acc) => {
                                  const isRevealed = Boolean(
                                    revealedAccounts[acc._id]
                                  );
                                  return (
                                    <tr
                                      key={acc._id}
                                      className="hover:bg-slate-50/70"
                                    >
                                      <td className="px-4 py-3">
                                        <div className="flex items-center gap-1">
                                          <span className="font-mono text-xs font-semibold text-slate-900">
                                            {isRevealed
                                              ? acc.accountNumber
                                              : maskAccountNumber(
                                                  acc.accountNumber
                                                )}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              toggleAccountMask(acc._id)
                                            }
                                            title={
                                              isRevealed
                                                ? "Mask number"
                                                : "Show full number"
                                            }
                                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                          >
                                            {isRevealed ? (
                                              <EyeOff size={13} />
                                            ) : (
                                              <Eye size={13} />
                                            )}
                                          </button>
                                          <CopyButton
                                            value={acc.accountNumber}
                                          />
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5 capitalize">
                                          {acc.savingsProduct?.productName ||
                                            acc.accountType?.replaceAll(
                                              "_",
                                              " "
                                            )}
                                          {acc.branch?.branchName
                                            ? ` • ${acc.branch.branchName}`
                                            : ""}
                                        </p>
                                      </td>
                                      <td className="px-4 py-3">
                                        <StatusBadge status={acc.status} />
                                      </td>
                                      <td className="px-4 py-3 text-right text-xs tabular-nums text-slate-600">
                                        {formatINR(
                                          acc.withdrawableBalance ?? acc.balance
                                        )}
                                      </td>
                                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                                        {formatINR(
                                          acc.availableBalance ?? acc.balance
                                        )}
                                      </td>
                                      <td className="px-4 py-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedAccountId(acc._id);
                                            setActiveTab("accounts");
                                          }}
                                          className="text-xs font-medium text-[#0F2942] hover:underline"
                                        >
                                          View →
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {/* Term Deposit Accounts Table */}
                      {termDepositAccounts.length > 0 && (
                        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <h2 className="text-sm font-semibold text-slate-900">
                              Term Deposit Accounts
                            </h2>
                            <button
                              type="button"
                              onClick={() => setActiveTab("products")}
                              className="text-xs font-medium text-[#0F2942] hover:underline"
                            >
                              FD &amp; RD Details →
                            </button>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                                <tr>
                                  <th className="px-4 py-2.5">Account</th>
                                  <th className="px-4 py-2.5">Type</th>
                                  <th className="px-4 py-2.5">Status</th>
                                  <th className="px-4 py-2.5 text-right">
                                    Deposited Balance
                                  </th>
                                  <th className="px-4 py-2.5 text-right">
                                    Statement
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {termDepositAccounts.map((acc) => (
                                  <tr
                                    key={acc._id}
                                    className="hover:bg-slate-50/70"
                                  >
                                    <td className="px-4 py-2.5">
                                      <div className="flex items-center gap-1">
                                        <span className="font-mono text-xs font-medium text-slate-900">
                                          {acc.accountNumber}
                                        </span>
                                        <CopyButton value={acc.accountNumber} />
                                      </div>
                                    </td>
                                    <td className="px-4 py-2.5 text-xs capitalize text-slate-600">
                                      {acc.accountType?.replaceAll("_", " ")}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <StatusBadge status={acc.status} />
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                                      {formatINR(acc.balance)}
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedAccountId(acc._id);
                                          setActiveTab("accounts");
                                        }}
                                        className="text-xs font-medium text-[#0F2942] hover:underline"
                                      >
                                        View →
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Recent Transactions Table */}
                      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                          <h2 className="text-sm font-semibold text-slate-900">
                            Recent Transactions
                          </h2>
                          <button
                            type="button"
                            onClick={() => setActiveTab("accounts")}
                            className="text-xs font-medium text-[#0F2942] hover:underline"
                          >
                            Full Passbook →
                          </button>
                        </div>

                        {recentActivity.length === 0 ? (
                          <p className="p-5 text-sm text-slate-500">
                            No transactions posted on your accounts yet.
                          </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                                <tr>
                                  <th className="px-4 py-2.5">Date</th>
                                  <th className="px-4 py-2.5">Particulars</th>
                                  <th className="px-4 py-2.5 text-right">
                                    Amount
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {recentActivity.map((item) => (
                                  <tr
                                    key={item.id}
                                    className="hover:bg-slate-50/70"
                                  >
                                    <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                                      {formatDate(item.date)}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <p className="text-xs sm:text-sm font-medium text-slate-900">
                                          {item.title}
                                        </p>
                                        {item.status !== "posted" &&
                                          item.status !== "approved" && (
                                            <StatusBadge status={item.status} />
                                          )}
                                      </div>
                                      <p className="text-[11px] text-slate-500 font-mono">
                                        A/C {maskAccountNumber(item.accountNumber)}
                                      </p>
                                    </td>
                                    <td
                                      className={`px-4 py-2.5 text-right text-sm font-semibold tabular-nums whitespace-nowrap ${
                                        item.isCredit
                                          ? "text-emerald-700"
                                          : "text-slate-900"
                                      }`}
                                    >
                                      {item.isCredit ? "+" : "-"}
                                      {formatINR(item.amount)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Rail: Upcoming Dues & Maturities + Quick Services */}
                    <div className="xl:col-span-4 space-y-5">
                      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                            <CalendarClock
                              size={15}
                              className="text-[#0F2942]"
                            />
                            Upcoming Dues &amp; Maturities
                          </h2>
                        </div>

                        {upcomingDues.length === 0 ? (
                          <p className="p-4 text-xs text-slate-500">
                            No upcoming EMIs, RD installments, or FD
                            maturities.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {upcomingDues.map((item) => (
                              <div
                                key={item.id}
                                className="px-4 py-3 flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0F2942]">
                                      {item.kind}
                                    </span>
                                    {item.overdue && (
                                      <StatusBadge status="overdue" />
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-xs font-mono text-slate-700 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    Due {formatDate(item.dueDate)}
                                  </p>
                                </div>
                                <span className="text-xs font-semibold tabular-nums text-slate-900 shrink-0">
                                  {formatINR(item.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                        <div className="border-b border-slate-200 px-4 py-3">
                          <h2 className="text-sm font-semibold text-slate-900">
                            Quick Services
                          </h2>
                        </div>
                        <div className="divide-y divide-slate-100 text-xs">
                          <button
                            type="button"
                            onClick={() => setActiveTab("accounts")}
                            className="w-full px-4 py-3 flex items-center justify-between text-slate-700 hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <FileText size={14} className="text-[#0F2942]" />
                              Download Account Statement
                            </span>
                            <ChevronRight size={14} className="text-slate-400" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveTab("products")}
                            className="w-full px-4 py-3 flex items-center justify-between text-slate-700 hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <PiggyBank size={14} className="text-[#0F2942]" />
                              RD Installments &amp; Loan Schedule
                            </span>
                            <ChevronRight size={14} className="text-slate-400" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveTab("profile")}
                            className="w-full px-4 py-3 flex items-center justify-between text-slate-700 hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <KeyRound size={14} className="text-[#0F2942]" />
                              Change Password &amp; KYC Info
                            </span>
                            <ChevronRight size={14} className="text-slate-400" />
                          </button>
                        </div>

                        <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3 flex items-center justify-between text-xs">
                          <span className="text-slate-500">KYC Status</span>
                          <StatusBadge status={overview.customer?.kycStatus} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "accounts" && (
                <div className="space-y-4">
                  <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Account
                      </label>
                      <select
                        value={selectedAccountId}
                        onChange={(e) => setSelectedAccountId(e.target.value)}
                        className="rounded border border-slate-300 px-3 py-2 text-sm font-mono"
                      >
                        {accounts.map((a) => (
                          <option key={a._id} value={a._id}>
                            {a.accountNumber} (
                            {a.accountType?.replaceAll("_", " ")}) —{" "}
                            {formatINR(a.balance)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {statement?.account && (
                      <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
                        <div>
                          <span className="text-slate-500">Ledger: </span>
                          <strong className="tabular-nums text-slate-900">
                            {formatINR(statement.account.balance)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Available: </span>
                          <strong className="tabular-nums text-[#0F2942]">
                            {formatINR(
                              statement.account.availableBalance ??
                                statement.account.balance
                            )}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="no-print rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      <div className="relative lg:col-span-2">
                        <Search
                          size={15}
                          className="pointer-events-none absolute left-3 top-2.5 text-slate-400"
                        />
                        <input
                          type="text"
                          value={stmtSearch}
                          onChange={(e) => setStmtSearch(e.target.value)}
                          placeholder="Search reference or description..."
                          className="w-full rounded border border-slate-300 py-2 pl-9 pr-3 text-xs sm:text-sm"
                        />
                      </div>

                      <select
                        value={stmtEntryType}
                        onChange={(e) => setStmtEntryType(e.target.value)}
                        className="rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                      >
                        <option value="">All Entry Types</option>
                        <option value="credit">Credits Only (+)</option>
                        <option value="debit">Debits Only (-)</option>
                      </select>

                      <input
                        type="date"
                        value={stmtFromDate}
                        onChange={(e) => setStmtFromDate(e.target.value)}
                        title="From date"
                        className="rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                      />

                      <input
                        type="date"
                        value={stmtToDate}
                        onChange={(e) => setStmtToDate(e.target.value)}
                        title="To date"
                        className="rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>
                          Showing {filteredStatementEntries.length} of{" "}
                          {statement?.entries?.length || 0} entries
                        </span>
                        {(stmtSearch ||
                          stmtEntryType ||
                          stmtFromDate ||
                          stmtToDate) && (
                          <button
                            type="button"
                            onClick={() => {
                              setStmtSearch("");
                              setStmtEntryType("");
                              setStmtFromDate("");
                              setStmtToDate("");
                            }}
                            className="font-medium text-[#0F2942] hover:underline"
                          >
                            Clear filters
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={filteredStatementEntries.length === 0}
                          onClick={handleDownloadStatementCsv}
                          className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Download size={14} />
                          Download CSV
                        </button>
                        <button
                          type="button"
                          disabled={!statement?.account}
                          onClick={() => window.print()}
                          className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Printer size={14} />
                          Print Statement
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    id="printable-portal-statement"
                    className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
                  >
                    {statement?.account && (
                      <div className="hidden print:block border-b border-slate-300 p-4 space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-bold uppercase tracking-wide text-[#0F2942]">
                              Utkal Finance NetBanking — Account Passbook Statement
                            </p>
                            <p className="text-xs text-slate-600">
                              {overview?.customer?.fullName} (
                              {overview?.customer?.customerCode})
                            </p>
                          </div>
                          <div className="text-right text-xs text-slate-600">
                            <p className="font-mono font-semibold text-slate-900">
                              A/C: {statement.account.accountNumber}
                            </p>
                            {statement.account.branch?.branchName && (
                              <p>
                                {statement.account.branch.branchName} • IFSC{" "}
                                {statement.account.branch.ifscCode}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-slate-700 pt-1">
                          <span>
                            Closing Balance:{" "}
                            <strong>
                              {formatINR(statement.account.balance)}
                            </strong>
                          </span>
                          <span>
                            Period:{" "}
                            {stmtFromDate || stmtToDate
                              ? `${stmtFromDate || "Start"} to ${
                                  stmtToDate || "Today"
                                }`
                              : "Latest 200 entries"}
                          </span>
                        </div>
                      </div>
                    )}

                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3">Entry Type</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3 text-right">
                            Running Balance
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStatementEntries.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="p-6 text-center text-slate-500"
                            >
                              {statement?.entries?.length
                                ? "No transactions match the selected filters."
                                : "No ledger transactions posted on this account yet."}
                            </td>
                          </tr>
                        ) : (
                          filteredStatementEntries.map((entry) => (
                            <tr key={entry._id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                                {formatDateTime(
                                  entry.postedAt || entry.createdAt
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-slate-700">
                                {entry.transaction?.referenceNumber || "-"}
                              </td>
                              <td className="px-4 py-3 text-slate-900">
                                {entry.transaction?.description ||
                                  entry.transaction?.transactionType ||
                                  "-"}
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge status={entry.entryType} />
                              </td>
                              <td
                                className={`px-4 py-3 text-right font-medium tabular-nums ${
                                  entry.entryType === "credit"
                                    ? "text-emerald-700"
                                    : "text-slate-900"
                                }`}
                              >
                                {entry.entryType === "credit" ? "+" : "-"}
                                {formatINR(entry.amount)}
                              </td>
                              <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                                {entry.runningBalance !== undefined
                                  ? formatINR(entry.runningBalance)
                                  : "-"}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === "products" && (
                <div className="space-y-5">
                  <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                    <div className="border-b border-slate-200 px-4 py-3">
                      <h2 className="text-sm font-semibold text-slate-900">
                        Fixed Deposits ({termDeposits.fixedDeposits?.length || 0})
                      </h2>
                    </div>
                    {(termDeposits.fixedDeposits || []).length === 0 ? (
                      <p className="p-5 text-sm text-slate-500">
                        No fixed deposits linked to your profile.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">FD Number</th>
                              <th className="px-4 py-2.5 text-right">
                                Principal
                              </th>
                              <th className="px-4 py-2.5">Rate / Tenure</th>
                              <th className="px-4 py-2.5 text-right">
                                Maturity Value
                              </th>
                              <th className="px-4 py-2.5">Maturity Date</th>
                              <th className="px-4 py-2.5">Auto-Renew</th>
                              <th className="px-4 py-2.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {termDeposits.fixedDeposits.map((fd) => {
                              const principal = (fd.principalPaise || 0) / 100;
                              const maturity =
                                (fd.maturityAmountPaise || 0) / 100;
                              const interest = Math.max(0, maturity - principal);
                              return (
                                <tr
                                  key={fd._id}
                                  className="hover:bg-slate-50/70"
                                >
                                  <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-900">
                                    {fd.fdNumber}
                                  </td>
                                  <td className="px-4 py-2.5 text-right tabular-nums">
                                    {formatINR(principal)}
                                  </td>
                                  <td className="px-4 py-2.5 text-xs text-slate-600">
                                    {fd.interestRate}% p.a. • {fd.tenureMonths}m
                                  </td>
                                  <td className="px-4 py-2.5 text-right tabular-nums">
                                    <p className="font-semibold text-slate-900">
                                      {formatINR(maturity)}
                                    </p>
                                    {interest > 0 && (
                                      <p className="text-[11px] text-emerald-700">
                                        +{formatINR(interest)} interest
                                      </p>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 text-xs text-slate-600">
                                    {formatDate(fd.maturityDate)}
                                  </td>
                                  <td className="px-4 py-2.5 text-xs text-slate-600">
                                    {fd.autoRenew ? "Yes" : "No"}
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <StatusBadge status={fd.status} />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                    <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5">
                      Recurring Deposits (
                      {termDeposits.recurringDeposits?.length || 0})
                    </h2>
                    {(termDeposits.recurringDeposits || []).length === 0 ? (
                      <p className="text-sm text-slate-500 py-2">
                        No recurring deposits linked to your profile.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {termDeposits.recurringDeposits.map((rd) => {
                          const installments = rd.installments || [];
                          const paidInstallments = installments.filter(
                            (i) => i.status === "paid"
                          );
                          const paidCount = paidInstallments.length;
                          const depositedSoFar =
                            paidInstallments.reduce(
                              (sum, i) => sum + (i.amountPaise || 0),
                              0
                            ) / 100;
                          const missedCount = installments.filter(
                            (i) => i.status === "missed"
                          ).length;
                          const totalCount =
                            rd.tenureMonths || installments.length || 1;
                          const pct = Math.min(
                            100,
                            Math.round((paidCount / totalCount) * 100)
                          );
                          return (
                            <div
                              key={rd._id}
                              className="rounded-lg border border-slate-200 p-4 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-mono text-sm font-semibold text-[#0F2942]">
                                      {rd.rdNumber}
                                    </p>
                                    <StatusBadge status={rd.status} />
                                  </div>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {rd.interestRate}% p.a. • {rd.tenureMonths}m •
                                    Matures {formatDate(rd.maturityDate)}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-5 text-sm">
                                  <div>
                                    <p className="text-[11px] text-slate-500">
                                      Monthly
                                    </p>
                                    <p className="font-semibold tabular-nums">
                                      {formatINR(
                                        (rd.monthlyInstallmentPaise || 0) / 100
                                      )}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[11px] text-slate-500">
                                      Deposited
                                    </p>
                                    <p className="font-semibold tabular-nums text-slate-900">
                                      {formatINR(depositedSoFar)}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[11px] text-slate-500">
                                      Maturity
                                    </p>
                                    <p className="font-bold tabular-nums">
                                      {formatINR(
                                        (rd.maturityAmountPaise || 0) / 100
                                      )}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedRdId((p) =>
                                        p === rd._id ? null : rd._id
                                      )
                                    }
                                    className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-slate-50"
                                  >
                                    {expandedRdId === rd._id
                                      ? "Hide Installments"
                                      : "Installment Schedule"}
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-xs text-slate-600">
                                  <span>
                                    Progress: <strong>{paidCount}</strong> /{" "}
                                    {totalCount} paid ({pct}%)
                                  </span>
                                  {missedCount > 0 && (
                                    <span className="font-medium text-rose-600">
                                      {missedCount} missed
                                    </span>
                                  )}
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-[#0F2942] transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>

                              {expandedRdId === rd._id &&
                                installments.length > 0 && (
                                  <div className="mt-2 border-t border-slate-200 pt-3 max-h-56 overflow-y-auto">
                                    <table className="w-full text-left text-xs">
                                      <thead className="bg-slate-50 text-slate-500 uppercase">
                                        <tr>
                                          <th className="px-3 py-2">#</th>
                                          <th className="px-3 py-2">
                                            Due Date
                                          </th>
                                          <th className="px-3 py-2 text-right">
                                            Amount
                                          </th>
                                          <th className="px-3 py-2">Status</th>
                                          <th className="px-3 py-2">Paid On</th>
                                          <th className="px-3 py-2">Receipt</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {installments.map((inst) => (
                                          <tr key={inst.installmentNumber}>
                                            <td className="px-3 py-1.5 font-medium">
                                              #{inst.installmentNumber}
                                            </td>
                                            <td className="px-3 py-1.5">
                                              {formatDate(inst.dueDate)}
                                            </td>
                                            <td className="px-3 py-1.5 text-right tabular-nums">
                                              {formatINR(
                                                (inst.amountPaise || 0) / 100
                                              )}
                                            </td>
                                            <td className="px-3 py-1.5">
                                              <StatusBadge status={inst.status} />
                                            </td>
                                            <td className="px-3 py-1.5 text-slate-500">
                                              {inst.paidAt
                                                ? formatDate(inst.paidAt)
                                                : "-"}
                                            </td>
                                            <td className="px-3 py-1.5 font-mono">
                                              {inst.receiptNumber || "-"}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <h2 className="text-sm font-semibold text-slate-900">
                        Loans &amp; EMI Schedules ({loans.length})
                      </h2>
                      {loans.some((l) => l.status === "rejected") && (
                        <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showRejectedLoans}
                            onChange={(e) =>
                              setShowRejectedLoans(e.target.checked)
                            }
                            className="rounded border-slate-300"
                          />
                          Show rejected applications
                        </label>
                      )}
                    </div>
                    {loans.length === 0 ? (
                      <p className="text-sm text-slate-500 py-2">
                        No loans linked to your profile.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {loans
                          .filter(
                            (loan) =>
                              showRejectedLoans || loan.status !== "rejected"
                          )
                          .map((loan) => {
                            const isDisbursed = loan.status === "disbursed";
                            const isClosed = loan.status === "closed";
                            const isRejected = loan.status === "rejected";
                            const canShowSchedule =
                              (isDisbursed || isClosed) &&
                              Array.isArray(loan.emiSchedule) &&
                              loan.emiSchedule.length > 0;
                            const amountLabel = isDisbursed
                              ? "Outstanding"
                              : isClosed
                                ? "Outstanding"
                                : "Applied Amount";
                            const amountValue = isDisbursed
                              ? (loan.outstandingPrincipalPaise || 0) / 100
                              : isClosed
                                ? 0
                                : (loan.principalPaise || 0) / 100;

                            return (
                              <div
                                key={loan._id}
                                className={`rounded-lg border p-4 ${
                                  isRejected
                                    ? "border-slate-200 bg-slate-50/60"
                                    : "border-slate-200"
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <p className="font-mono text-sm font-semibold text-[#0F2942]">
                                        {loan.loanNumber}
                                      </p>
                                      <StatusBadge status={loan.status} />
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                      <span className="capitalize">
                                        {loan.loanProduct?.productName ||
                                          `${loan.loanType} Loan`}
                                      </span>{" "}
                                      •{" "}
                                      {loan.repaymentFrequency === "fortnightly"
                                        ? "15 Days"
                                        : loan.repaymentFrequency || "Monthly"}{" "}
                                      • {loan.interestRate}% p.a. •{" "}
                                      {loan.installmentsCount || loan.tenureMonths}{" "}
                                      {loan.repaymentFrequency === "daily"
                                        ? "days"
                                        : loan.repaymentFrequency === "weekly"
                                          ? "wks"
                                          : loan.repaymentFrequency ===
                                              "fortnightly"
                                            ? "inst."
                                            : "m"}
                                    </p>
                                    {isRejected && loan.rejectionReason && (
                                      <p className="mt-1 text-xs text-rose-700">
                                        Reason: {loan.rejectionReason}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-5 text-sm">
                                    <div>
                                      <p className="text-[11px] text-slate-500">
                                        {amountLabel}
                                      </p>
                                      <p
                                        className={`font-bold tabular-nums ${
                                          isRejected
                                            ? "text-slate-500 font-medium"
                                            : "text-slate-900"
                                        }`}
                                      >
                                        {formatINR(amountValue)}
                                      </p>
                                    </div>
                                    {!isRejected && (
                                      <div>
                                        <p className="text-[11px] text-slate-500">
                                          {isDisbursed ? "EMI" : "Est. EMI"}
                                        </p>
                                        <p className="font-medium tabular-nums">
                                          {formatINR(
                                            (loan.emiPaise || 0) / 100
                                          )}
                                        </p>
                                      </div>
                                    )}
                                    {canShowSchedule && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedLoanId((p) =>
                                            p === loan._id ? null : loan._id
                                          )
                                        }
                                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-slate-50"
                                      >
                                        {expandedLoanId === loan._id
                                          ? "Hide Schedule"
                                          : "EMI Schedule"}
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {canShowSchedule &&
                                  expandedLoanId === loan._id && (
                                    <div className="mt-3 border-t border-slate-200 pt-3 max-h-56 overflow-y-auto">
                                      <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-50 text-slate-500 uppercase">
                                          <tr>
                                            <th className="px-3 py-2">#</th>
                                            <th className="px-3 py-2">
                                              Due Date
                                            </th>
                                            <th className="px-3 py-2 text-right">
                                              EMI
                                            </th>
                                            <th className="px-3 py-2 text-right">
                                              Paid
                                            </th>
                                            <th className="px-3 py-2">
                                              Status
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {loan.emiSchedule.map((inst) => (
                                            <tr key={inst.installmentNumber}>
                                              <td className="px-3 py-1.5">
                                                #{inst.installmentNumber}
                                              </td>
                                              <td className="px-3 py-1.5">
                                                {formatDate(inst.dueDate)}
                                              </td>
                                              <td className="px-3 py-1.5 text-right tabular-nums">
                                                {formatINR(
                                                  (inst.emiPaise || 0) / 100
                                                )}
                                              </td>
                                              <td className="px-3 py-1.5 text-right tabular-nums">
                                                {formatINR(
                                                  (inst.paidAmountPaise || 0) /
                                                    100
                                                )}
                                              </td>
                                              <td className="px-3 py-1.5">
                                                <StatusBadge
                                                  status={inst.status}
                                                />
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "profile" && overview?.customer && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="space-y-5">
                    <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                          <UserRound size={16} className="text-[#0F2942]" />
                          Personal &amp; Contact Information
                        </h2>
                        <StatusBadge status={overview.customer.status} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">Full Name</p>
                          <p className="font-medium text-slate-900">
                            {overview.customer.fullName || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Customer Code (CIF)
                          </p>
                          <div className="flex items-center gap-1">
                            <p className="font-mono text-xs sm:text-sm font-semibold text-[#0F2942]">
                              {overview.customer.customerCode}
                            </p>
                            <CopyButton
                              value={overview.customer.customerCode}
                            />
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Mobile Number
                          </p>
                          <p className="font-mono text-slate-900">
                            {overview.customer.phone || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Email Address
                          </p>
                          <p className="text-slate-900 break-all">
                            {overview.customer.email ||
                              overview.security?.email ||
                              user?.email ||
                              "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Father / Spouse
                          </p>
                          <p className="text-slate-900">
                            {overview.customer.fatherOrSpouseName || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Date of Birth / Gender
                          </p>
                          <p className="text-slate-900 capitalize">
                            {formatDate(overview.customer.dateOfBirth)} •{" "}
                            {overview.customer.gender || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Occupation</p>
                          <p className="text-slate-900 capitalize">
                            {overview.customer.occupation || "-"}
                          </p>
                        </div>
                        <div className="sm:col-span-2">
                          <p className="text-xs text-slate-500">
                            Registered Address
                          </p>
                          <p className="text-slate-900">
                            {[
                              overview.customer.address?.line1,
                              overview.customer.address?.line2,
                              overview.customer.address?.city,
                              overview.customer.address?.state,
                              overview.customer.address?.pincode,
                            ]
                              .filter(Boolean)
                              .join(", ") || "-"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                      <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5 flex items-center gap-2">
                        <Building2 size={16} className="text-[#0F2942]" />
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
                          <p className="text-xs text-slate-500">
                            Branch IFSC Code
                          </p>
                          <div className="flex items-center gap-1">
                            <p className="font-mono text-xs sm:text-sm font-semibold text-slate-900">
                              {homeBranch?.ifscCode || "-"}
                            </p>
                            <CopyButton value={homeBranch?.ifscCode} />
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Membership ID &amp; Status
                          </p>
                          <p className="font-mono text-xs sm:text-sm font-medium text-slate-900 mt-0.5">
                            {overview.customer.membershipId || "Not assigned"}{" "}
                            <span className="font-sans text-xs text-slate-500 capitalize">
                              ({overview.customer.membershipStatus || "none"}
                              {overview.customer.membershipFeeAmount
                                ? ` • ₹${overview.customer.membershipFeeAmount}`
                                : ""}
                              )
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            KYC Verification Status
                          </p>
                          <div className="mt-1">
                            <StatusBadge status={overview.customer.kycStatus} />
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            KYC Verified On
                          </p>
                          <p className="text-slate-900">
                            {overview.customer.kycVerifiedAt
                              ? formatDate(overview.customer.kycVerifiedAt)
                              : "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Aadhaar (Masked)
                          </p>
                          <p className="font-mono text-slate-900">
                            {overview.customer.aadhaarMasked || "Not on file"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            PAN (Masked)
                          </p>
                          <p className="font-mono text-slate-900">
                            {overview.customer.panMasked || "Not on file"}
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
                          <p className="text-xs text-slate-500">
                            Portal Login ID
                          </p>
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
                          <p className="text-xs text-slate-500">
                            Password Status
                          </p>
                          <div className="mt-1">
                            <StatusBadge
                              status={
                                user?.mustChangePassword ? "pending" : "active"
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            NetBanking Access
                          </p>
                          <p className="font-medium text-emerald-700">
                            {overview.customer.portalEnabled
                              ? "Enabled"
                              : "Disabled"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <form
                      onSubmit={handleChangePassword}
                      className="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
                    >
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5 flex items-center gap-2">
                          <KeyRound size={16} className="text-[#0F2942]" />
                          Change NetBanking Password
                        </h2>
                        <p className="mt-2 text-xs text-slate-500">
                          Use at least 8 characters including uppercase,
                          lowercase, a number, and a special character.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Current Password *
                          </label>
                          <input
                            type="password"
                            required
                            value={pwdForm.currentPassword}
                            onChange={(e) =>
                              setPwdForm((p) => ({
                                ...p,
                                currentPassword: e.target.value,
                              }))
                            }
                            placeholder="Enter current password"
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            New Password *
                          </label>
                          <input
                            type="password"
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
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Confirm New Password *
                          </label>
                          <input
                            type="password"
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
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={pwdSaving}
                        className="w-full rounded bg-[#0F2942] py-2.5 text-sm font-medium text-white hover:bg-[#17395B] disabled:opacity-50"
                      >
                        {pwdSaving ? "Updating Password..." : "Update Password"}
                      </button>
                    </form>
                  </div>
                </div>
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
