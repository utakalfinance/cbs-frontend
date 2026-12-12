import { useEffect, useState } from "react";
import { CheckCircle, Download, Printer } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import usePermission from "../../hooks/usePermission";
import api from "../../lib/api";
import { formatINR as formatBalance } from "../../utils/formatters";

const labels = {
  savings: "Savings Account",
  current: "Current Account",
  fixed_deposit: "Fixed Deposit",
  recurring_deposit: "Recurring Deposit",
};

const modeOfOpLabels = {
  single: "Single",
  either_or_survivor: "Either or Survivor",
  former_or_survivor: "Former or Survivor",
  jointly: "Jointly",
  anyone_or_survivor: "Anyone or Survivor",
  minor_with_guardian: "Minor (Operated by Guardian)",
  sole_proprietor: "Sole Proprietor",
  any_two_jointly: "Any Two Signatories Jointly",
  authorized_signatory: "Authorized Signatory",
};

const turnoverLabels = {
  below_1l: "Below ₹1 Lakh",
  "1l_to_5l": "₹1 Lakh – ₹5 Lakhs",
  "5l_to_25l": "₹5 Lakhs – ₹25 Lakhs",
  above_25l: "Above ₹25 Lakhs",
};

const escapeHtml = (val = "") =>
  String(val ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const freezeLabels = {
  debit_freeze: "Debit Freeze (Post No Debits)",
  credit_freeze: "Credit Freeze (Post No Credits)",
  total_freeze: "Total Freeze",
};

const formatUserRef = (user) => {
  if (!user) return null;
  if (typeof user === "string") return user;
  return user.employeeId ? `${user.name} (${user.employeeId})` : user.name;
};

export default function AccountDetails({ account, onRefreshAccount }) {
  const { user } = useAuth();
  const { can } = usePermission();
  const [activeTab, setActiveTab] = useState("overview");
  const [statementEntries, setStatementEntries] = useState([]);
  const [statementPagination, setStatementPagination] = useState({});
  const [statementPage, setStatementPage] = useState(1);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loadingStatement, setLoadingStatement] = useState(false);
  const [statementError, setStatementError] = useState("");
  const [postingInitialDeposit, setPostingInitialDeposit] = useState(false);
  const [initialDepositMsg, setInitialDepositMsg] = useState("");
  const [initialDepositErr, setInitialDepositErr] = useState("");

  const accountId = account?._id;

  useEffect(() => {
    if (activeTab !== "statement" || !accountId) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await api.get(`/accounts/${accountId}/statement`, {
          params: {
            page: statementPage,
            limit: 25,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
          },
        });
        if (!cancelled) {
          setStatementError("");
          setStatementEntries(response.data?.data?.entries || []);
          setStatementPagination(response.data?.data?.pagination || {});
        }
      } catch (err) {
        if (!cancelled) {
          setStatementError(
            err.response?.data?.message || "Unable to load account statement."
          );
        }
      } finally {
        if (!cancelled) setLoadingStatement(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTab, accountId, statementPage, fromDate, toDate]);

  if (!account) return null;

  const resolvedBranch = account.branch || account.customer?.homeBranch || null;
  const branchDisplay = resolvedBranch
    ? `${resolvedBranch.branchName} (${resolvedBranch.branchCode})${resolvedBranch.ifscCode ? ` • IFSC: ${resolvedBranch.ifscCode}` : ""}`
    : "Not assigned";

  const linkedInitDeposit = account.initialDeposit?.deposit;
  const linkedInitDepositId = linkedInitDeposit?._id || linkedInitDeposit;
  const hasPendingInitialDeposit =
    account.status === "active" &&
    Boolean(linkedInitDepositId) &&
    ["pending", "verified"].includes(linkedInitDeposit?.status);
  const initMakerId =
    linkedInitDeposit?.initiatedBy?._id || linkedInitDeposit?.initiatedBy;
  const currentUserId = user?.id || user?._id;
  const initBlockedByMakerChecker =
    Boolean(initMakerId && currentUserId && initMakerId === currentUserId) &&
    user?.role !== "super_admin";
  const canPostInitialDeposit =
    hasPendingInitialDeposit &&
    can("deposits.approve") &&
    !initBlockedByMakerChecker;

  const handleApproveInitialDeposit = async () => {
    if (!linkedInitDepositId) return;
    try {
      setPostingInitialDeposit(true);
      setInitialDepositErr("");
      setInitialDepositMsg("");
      await api.patch(`/deposits/${linkedInitDepositId}/approve`);
      setInitialDepositMsg(
        "Initial funding deposit posted to ledger and balance updated."
      );
      await onRefreshAccount?.(account);
    } catch (err) {
      setInitialDepositErr(
        err.response?.data?.message || "Failed to approve initial deposit."
      );
    } finally {
      setPostingInitialDeposit(false);
    }
  };

  const sanitizeCsvCell = (val = "") => {
    const str = String(val ?? "");
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const exportCsv = () => {
    if (!statementEntries.length) return;
    const headers = [
      "Date",
      "Reference",
      "Type",
      "Narration",
      "Debit (INR)",
      "Credit (INR)",
      "Running Balance (INR)",
    ];
    const rows = statementEntries.map((e) => {
      const dateStr = e.postedAt
        ? new Date(e.postedAt).toLocaleString("en-IN")
        : "";
      const ref = e.transaction?.referenceNumber || "";
      const txType = e.transaction?.transactionType || "";
      const desc = e.transaction?.description || "";
      const debit = e.entryType === "debit" ? (e.amount ?? 0).toFixed(2) : "";
      const credit = e.entryType === "credit" ? (e.amount ?? 0).toFixed(2) : "";
      const bal = (e.runningBalance ?? 0).toFixed(2);
      return [dateStr, ref, txType, desc, debit, credit, bal]
        .map(sanitizeCsvCell)
        .join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${account.accountNumber}-statement.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const details = [
    ["Account Number", account.accountNumber],
    ["Home Branch", branchDisplay],
    ["Customer Name", account.customer?.fullName],
    ["Customer ID", account.customer?.customerCode],
    ["Phone Number", account.customer?.phone],
    ["Email", account.customer?.email],
    ["Account Type", labels[account.accountType]],
    [
      "Product / Scheme",
      account.savingsProduct
        ? `${account.savingsProduct.productName} (${account.savingsProduct.productCode})`
        : ["savings", "current"].includes(account.accountType)
          ? `Default ${account.accountType} Scheme`
          : null,
    ],
    [
      "Interest Rate",
      account.savingsProduct?.interestRate !== undefined
        ? `${Number(account.savingsProduct.interestRate).toFixed(2)}% p.a.`
        : null,
    ],
    [
      "Portal Eligibility",
      account.savingsProduct
        ? account.savingsProduct.portalEligible
          ? "Eligible"
          : "Restricted (Branch Only)"
        : null,
    ],
    [
      "Scheme Daily Limits",
      account.savingsProduct
        ? `WD: ${formatBalance((account.savingsProduct.dailyWithdrawalLimitPaise || 0) / 100)} • TRF: ${formatBalance((account.savingsProduct.dailyTransferLimitPaise || 0) / 100)}`
        : null,
    ],
    ["Account Mode", account.accountMode || "single"],
    [
      "Mode of Operation",
      modeOfOpLabels[account.modeOfOperation] || account.modeOfOperation || "Single",
    ],
    [
      "Account Status",
      account.status === "frozen" && account.freezeType
        ? `${account.status} (${freezeLabels[account.freezeType] || account.freezeType})`
        : account.status,
    ],
    ["Status Reason", account.statusReason],
    ["Currency", account.currency],
    [
      "Opened On",
      account.openedAt
        ? new Date(account.openedAt).toLocaleDateString("en-IN")
        : "-",
    ],
    [
      "Last Customer Txn",
      account.lastCustomerTransactionAt
        ? new Date(account.lastCustomerTransactionAt).toLocaleString("en-IN")
        : "No transactions yet",
    ],
    ["Lien Reason", account.lienReason],
    ["Account Purpose", account.accountPurpose],
    [
      "Expected Turnover",
      account.expectedMonthlyTurnover
        ? turnoverLabels[account.expectedMonthlyTurnover] || account.expectedMonthlyTurnover
        : null,
    ],
    [
      "Opted Services",
      account.services
        ? [
            account.services.chequeBook && "Cheque Book",
            account.services.passbook && "Passbook",
            account.services.eStatement && "E-Statement",
            account.services.smsAlerts && "SMS Alerts",
            account.services.emailAlerts && "Email Alerts",
            account.services.portalAccess && "NetBanking",
          ]
            .filter(Boolean)
            .join(", ") || "None"
        : null,
    ],
    [
      "Initial Funding",
      account.initialDeposit?.depositReference
        ? `${formatBalance((account.initialDeposit.amountPaise || 0) / 100)} (${account.initialDeposit.paymentMode?.toUpperCase()} • ${account.initialDeposit.depositReference}${account.initialDeposit.deposit?.status ? ` • ${account.initialDeposit.deposit.status}` : ""})`
        : null,
    ],
    ["EDD Remarks", account.eddRemarks || null],
    ["EDD Verified By", formatUserRef(account.eddVerifiedBy)],
    ["Created By", formatUserRef(account.createdBy)],
    ["Approved By", formatUserRef(account.approvedBy)],
    ["Rejected By", formatUserRef(account.rejectedBy)],
    ["Frozen By", formatUserRef(account.frozenBy)],
    ["Closed By", formatUserRef(account.closedBy)],
    [
      "Nominee Status",
      account.nomineeOptOut
        ? "Opted Out"
        : account.nominee?.name
          ? "Registered"
          : "Not Registered",
    ],
    ["Nominee Name", account.nominee?.name],
    ["Nominee Relationship", account.nominee?.relationship],
    [
      "Nominee Date of Birth",
      account.nominee?.dateOfBirth
        ? new Date(account.nominee.dateOfBirth).toLocaleDateString("en-IN")
        : null,
    ],
    ["Nominee Mobile", account.nominee?.mobile],
    ["Nominee Address", account.nominee?.address],
    ["Nominee Guardian", account.nominee?.guardianName],
  ];

  const history = Array.isArray(account.statusHistory)
    ? [...account.statusHistory].reverse()
    : [];

  const jointHolders = Array.isArray(account.jointHolders)
    ? account.jointHolders
    : [];

  const authorizedSignatories = Array.isArray(account.authorizedSignatories)
    ? account.authorizedSignatories
    : [];

  const handlePrintWelcomeKit = () => {
    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) return;
    const opted = account.services
      ? [
          account.services.chequeBook && "Cheque Book",
          account.services.passbook && "Passbook",
          account.services.eStatement && "E-Statement",
          account.services.smsAlerts && "SMS Alerts",
          account.services.emailAlerts && "Email Alerts",
          account.services.portalAccess && "NetBanking Portal",
        ]
          .filter(Boolean)
          .join(", ") || "Standard"
      : "Standard";

    const nomineeSummary =
      account.accountMode === "corporate"
        ? "Not Applicable (Corporate Entity)"
        : account.nomineeOptOut
          ? "Customer Opted Out"
          : account.nominee?.name
            ? `${account.nominee.name} (${account.nominee.relationship})`
            : "Not Registered";

    const rowsHtml = [
      ["Account Number", account.accountNumber],
      ["Account Type", labels[account.accountType] || account.accountType],
      [
        "Product / Scheme",
        account.savingsProduct
          ? `${account.savingsProduct.productName} (${account.savingsProduct.productCode})`
          : "Standard",
      ],
      ["Customer Name", account.customer?.fullName || "-"],
      ["Customer CIF", account.customer?.customerCode || "-"],
      ["Home Branch", branchDisplay],
      ["Account Mode", account.accountMode || "single"],
      [
        "Mode of Operation",
        modeOfOpLabels[account.modeOfOperation] || account.modeOfOperation || "Single",
      ],
      ["Status", account.status],
      [
        "Opened On",
        account.openedAt ? new Date(account.openedAt).toLocaleDateString("en-IN") : "-",
      ],
      ["Services Enabled", opted],
      ["Nomination (Form DA-1)", nomineeSummary],
    ]
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;color:#6b7280;width:38%">${escapeHtml(k)}</td><td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#111827">${escapeHtml(v)}</td></tr>`
      )
      .join("");

    const logoUrl = `${window.location.origin}/logo.png`;
    win.document.write(`<!doctype html><html><head><title>Welcome Kit - ${escapeHtml(account.accountNumber)}</title></head><body style="font-family:system-ui,-apple-system,sans-serif;padding:32px;color:#111827"><div style="max-width:680px;margin:0 auto;border:1px solid #d1d5db;border-radius:10px;padding:24px"><div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><img src="${escapeHtml(logoUrl)}" alt="New Utkal Finance Ltd. Logo" style="width:44px;height:44px;object-fit:contain;border-radius:8px;border:1px solid #e5e7eb;padding:2px;background:#fff" /><div><h2 style="margin:0 0 2px;color:#1e3a8a">Account Welcome Summary</h2><p style="margin:0;font-size:13px;color:#6b7280">Issued on ${escapeHtml(new Date().toLocaleString("en-IN"))}</p></div></div><table style="width:100%;border-collapse:collapse;font-size:13px">${rowsHtml}</table><p style="margin-top:24px;font-size:12px;color:#6b7280">Please keep your account number and IFSC safe. Contact your home branch for passbook, cheque book, or KYC updates.</p></div><script>window.print();</script></body></html>`);
    win.document.close();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold">
            Account Information
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {account.accountNumber}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {account.status === "active" && (
            <button
              type="button"
              onClick={handlePrintWelcomeKit}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-100"
            >
              <Printer size={14} />
              Welcome Letter
            </button>
          )}
          <div className="inline-flex rounded-lg border bg-gray-50 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              activeTab === "overview"
                ? "bg-white text-blue-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("statement")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              activeTab === "statement"
                ? "bg-white text-blue-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Passbook / Statement
          </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 rounded-xl border bg-slate-50 p-3.5">
        <div>
          <p className="text-[11px] text-gray-500">Ledger Balance</p>
          <p className="mt-0.5 text-sm font-bold text-gray-900">
            {formatBalance(account.balance ?? 0)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500">Pending Holds</p>
          <p className="mt-0.5 text-sm font-semibold text-amber-700">
            {formatBalance(account.pendingHold ?? 0)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500">Uncleared Cheques</p>
          <p className="mt-0.5 text-sm font-semibold text-blue-700">
            {formatBalance(account.unclearedCheque ?? 0)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500">Lien / Earmark</p>
          <p className="mt-0.5 text-sm font-semibold text-red-700">
            {formatBalance(account.lienAmount ?? 0)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500">Min Balance</p>
          <p className="mt-0.5 text-sm font-semibold text-gray-700">
            {formatBalance(account.minimumBalance ?? 0)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500">Withdrawable</p>
          <p className="mt-0.5 text-sm font-bold text-green-700">
            {formatBalance(account.withdrawableBalance ?? account.availableBalance ?? account.balance ?? 0)}
          </p>
        </div>
      </div>

      {hasPendingInitialDeposit && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-950">
              <p className="font-semibold">
                Initial Funding Pay-in Slip Awaiting Teller Confirmation
              </p>
              <p className="mt-0.5 text-amber-800">
                {formatBalance((account.initialDeposit?.amountPaise || 0) / 100)} (
                {account.initialDeposit?.paymentMode?.toUpperCase()} •{" "}
                <span className="font-mono">
                  {account.initialDeposit?.depositReference}
                </span>
                ) — Post this slip after confirming receipt to credit the balance.
              </p>
            </div>

            {canPostInitialDeposit && (
              <button
                type="button"
                onClick={handleApproveInitialDeposit}
                disabled={postingInitialDeposit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle size={14} />
                {postingInitialDeposit
                  ? "Posting..."
                  : "Approve & Post Initial Deposit"}
              </button>
            )}
          </div>

          {initBlockedByMakerChecker && (
            <p className="text-[11px] font-medium text-amber-800">
              Maker-Checker control: Another authorized checker must approve this pay-in slip in Deposits.
            </p>
          )}
          {initialDepositErr && (
            <p className="text-xs font-medium text-red-700">{initialDepositErr}</p>
          )}
        </div>
      )}

      {initialDepositMsg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          {initialDepositMsg}
        </div>
      )}

      {activeTab === "overview" ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {details.map(([label, value]) => (
              <div key={label} className="border-b pb-3">
                <p className="text-xs text-gray-500">{label}</p>

                <p className="mt-1 text-sm font-medium capitalize text-gray-800">
                  {value || "Not available"}
                </p>
              </div>
            ))}
          </div>

          {jointHolders.length > 0 && (
            <div className="border-t pt-4">
              <h4 className="mb-2 text-sm font-semibold text-gray-900">
                Joint Account Co-Holders
              </h4>
              <div className="space-y-2">
                {jointHolders.map((h, idx) => (
                  <div
                    key={h.customer?._id || idx}
                    className="flex items-center justify-between rounded-lg border bg-gray-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">
                        {h.customer?.fullName || "Co-Holder"} (
                        {h.customer?.customerCode || "-"})
                      </p>
                      <p className="text-gray-500">
                        {h.relationship ? `Relationship: ${h.relationship}` : ""}
                        {h.customer?.phone ? ` • ${h.customer.phone}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] text-green-700 capitalize">
                      {h.customer?.kycStatus || "verified"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {authorizedSignatories.length > 0 && (
            <div className="border-t pt-4">
              <h4 className="mb-2 text-sm font-semibold text-gray-900">
                Corporate Authorized Signatories
              </h4>
              <div className="space-y-2">
                {authorizedSignatories.map((sig, idx) => (
                  <div
                    key={`${sig.name}-${idx}`}
                    className="flex items-center justify-between rounded-lg border bg-gray-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">{sig.name}</p>
                      <p className="text-gray-500">
                        {sig.designation || "Authorized Signatory"}
                      </p>
                    </div>
                    {sig.idNumberMasked && (
                      <span className="font-mono text-gray-600">
                        {sig.idNumberMasked}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="border-t pt-4">
              <h4 className="mb-3 text-sm font-semibold text-gray-900">
                Status, Nominee & Lien Audit Trail
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {history.map((entry, idx) => (
                  <div
                    key={`${entry.changedAt || idx}-${idx}`}
                    className="rounded-lg border bg-gray-50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold capitalize text-gray-800">
                        {entry.previousStatus && entry.previousStatus !== entry.status
                          ? `${entry.previousStatus} → `
                          : ""}
                        {entry.status}
                        {entry.freezeType ? ` (${entry.freezeType.replace("_", " ")})` : ""}
                      </span>
                      <span className="text-gray-500">
                        {entry.changedAt
                          ? new Date(entry.changedAt).toLocaleString("en-IN")
                          : "-"}
                      </span>
                    </div>
                    {entry.reason && (
                      <p className="mt-1 text-gray-700">{entry.reason}</p>
                    )}
                    {entry.changedBy && (
                      <p className="mt-0.5 text-gray-500">
                        By: {formatUserRef(entry.changedBy)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-gray-500">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setStatementPage(1);
                  }}
                  className="rounded-lg border px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-gray-500">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setStatementPage(1);
                  }}
                  className="rounded-lg border px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={exportCsv}
              disabled={!statementEntries.length}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-gray-50 disabled:opacity-40"
            >
              <Download size={14} />
              Export CSV
            </button>
          </div>

          {statementError && (
            <div className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
              {statementError}
            </div>
          )}

          {loadingStatement ? (
            <p className="py-8 text-center text-xs text-gray-500">
              Loading passbook entries...
            </p>
          ) : statementEntries.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-500">
              No posted ledger entries found for the selected period.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Reference & Narration</th>
                    <th className="px-3 py-2 text-right">Debit</th>
                    <th className="px-3 py-2 text-right">Credit</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {statementEntries.map((e) => (
                    <tr key={e._id}>
                      <td className="px-3 py-2 whitespace-nowrap text-gray-600">
                        {e.postedAt
                          ? new Date(e.postedAt).toLocaleDateString("en-IN")
                          : "-"}
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-medium text-gray-800">
                          {e.transaction?.referenceNumber || "-"}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {e.transaction?.description || e.transaction?.transactionType || ""}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-right text-red-700 font-medium whitespace-nowrap">
                        {e.entryType === "debit" ? formatBalance(e.amount) : "-"}
                      </td>
                      <td className="px-3 py-2 text-right text-green-700 font-medium whitespace-nowrap">
                        {e.entryType === "credit" ? formatBalance(e.amount) : "-"}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-gray-900 whitespace-nowrap">
                        {formatBalance(e.runningBalance ?? 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(statementPagination.totalPages || 0) > 1 && (
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>
                Page {statementPagination.page || statementPage} of{" "}
                {statementPagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={statementPage <= 1 || loadingStatement}
                  onClick={() => setStatementPage((p) => p - 1)}
                  className="rounded border px-2.5 py-1 disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={
                    loadingStatement ||
                    statementPage >= (statementPagination.totalPages || 1)
                  }
                  onClick={() => setStatementPage((p) => p + 1)}
                  className="rounded border px-2.5 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
