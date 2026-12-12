export {
  formatDate,
  formatDateTime,
  formatINR,
} from "../../../utils/formatters";

export const maskAccountNumber = (accountNumber = "") => {
  const clean = String(accountNumber).trim();
  if (clean.length <= 4) return clean || "-";
  return `•••• ${clean.slice(-4)}`;
};

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;

export const buildRecentActivity = (overview) => {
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
};

export const buildUpcomingDues = ({ loans, termDeposits, nowTimestamp }) => {
  const items = [];

  loans
    .filter((l) => l.status === "disbursed" && Array.isArray(l.emiSchedule))
    .forEach((loan) => {
      const nextEmi = loan.emiSchedule.find((i) => i.status !== "paid");
      if (nextEmi) {
        items.push({
          id: `loan-${loan._id}-${nextEmi.installmentNumber}`,
          kind: "Loan EMI",
          subtitle: `EMI #${nextEmi.installmentNumber}`,
          refCode: loan.loanNumber,
          title: `${loan.loanNumber} • EMI #${nextEmi.installmentNumber}`,
          dueDate: nextEmi.dueDate,
          amount: (nextEmi.emiPaise || loan.emiPaise || 0) / 100,
          overdue: new Date(nextEmi.dueDate).getTime() < nowTimestamp,
        });
      }
    });

  (termDeposits.recurringDeposits || [])
    .filter((rd) => rd.status === "active" && Array.isArray(rd.installments))
    .forEach((rd) => {
      const nextInst = rd.installments.find((i) => i.status !== "paid");
      if (nextInst) {
        items.push({
          id: `rd-${rd._id}-${nextInst.installmentNumber}`,
          kind: "RD Installment",
          subtitle: `Installment #${nextInst.installmentNumber}`,
          refCode: rd.rdNumber,
          title: `${rd.rdNumber} • Installment #${nextInst.installmentNumber}`,
          dueDate: nextInst.dueDate,
          amount: (nextInst.amountPaise || rd.monthlyInstallmentPaise || 0) / 100,
          overdue:
            nextInst.status === "missed" ||
            new Date(nextInst.dueDate).getTime() < nowTimestamp,
        });
      }
    });

  (termDeposits.fixedDeposits || [])
    .filter((fd) => fd.status === "active" && fd.maturityDate)
    .forEach((fd) => {
      items.push({
        id: `fd-${fd._id}`,
        kind: "FD Maturity",
        subtitle: `${fd.interestRate}% p.a.`,
        refCode: fd.fdNumber,
        title: `${fd.fdNumber} • ${fd.interestRate}% p.a.`,
        dueDate: fd.maturityDate,
        amount: (fd.maturityAmountPaise || 0) / 100,
        overdue: false,
      });
    });

  return items
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);
};

export const downloadStatementCsv = ({ statement, entries }) => {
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
  const csvRows = entries.map((entry) => [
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
