import { useState } from "react";
import { FileText, Lock } from "lucide-react";
import api from "../../../lib/api";
import UnderlineTabs from "../../../components/common/UnderlineTabs";
import { useToast } from "../../../hooks/useToast";
import { StatusBadge } from "./PortalShared";
import { formatDate, formatINR, pluralize } from "./portalUtils";

const DAY_MS = 24 * 60 * 60 * 1000;

export default function PortalProductsTab({ termDeposits, loans, onError }) {
  const toast = useToast();
  const [sectionTab, setSectionTab] = useState("all");
  const [expandedRdId, setExpandedRdId] = useState(null);
  const [expandedLoanId, setExpandedLoanId] = useState(null);
  const [showRejectedLoans, setShowRejectedLoans] = useState(true);
  const [downloadingKey, setDownloadingKey] = useState("");
  const [pdfNotice, setPdfNotice] = useState("");
  const [nowMs] = useState(() => Date.now());

  const fds = termDeposits?.fixedDeposits || [];
  const rds = termDeposits?.recurringDeposits || [];
  const allLoans = loans || [];

  const activeFds = fds.filter((f) => f.status === "active");
  const totalFdPrincipal =
    activeFds.reduce((s, f) => s + (f.principalPaise || 0), 0) / 100;

  const activeRds = rds.filter((r) => r.status === "active");
  const totalRdDeposited =
    activeRds.reduce((sum, rd) => {
      const paidPaise = (rd.installments || [])
        .filter((i) => i.status === "paid")
        .reduce((s, i) => s + (i.amountPaise || 0), 0);
      return sum + paidPaise;
    }, 0) / 100;

  const activeLoans = allLoans.filter((l) => l.status === "disbursed");
  const totalLoanOutstanding =
    activeLoans.reduce((s, l) => s + (l.outstandingPrincipalPaise || 0), 0) /
    100;

  const handleDownloadProtectedPdf = async ({ key, endpoint, fileName }) => {
    if (downloadingKey) return;
    try {
      setDownloadingKey(key);
      onError?.("");
      const { data } = await api.get(endpoint, { responseType: "blob" });
      const blob = new Blob([data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setPdfNotice(fileName);
      toast.success(`Downloaded ${fileName}`);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "Unable to download password-protected PDF";
      onError?.(msg);
      toast.error(msg);
    } finally {
      setDownloadingKey("");
    }
  };

  const showFd = sectionTab === "all" || sectionTab === "fd";
  const showRd = sectionTab === "all" || sectionTab === "rd";
  const showLoans = sectionTab === "all" || sectionTab === "loans";

  return (
    <div className="space-y-4">
      {/* 3-Column Portfolio Summary Strip */}
      <div className="rounded-lg border border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Active Fixed Deposits
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-blue-900">
            {formatINR(totalFdPrincipal)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pluralize(activeFds.length, "active FD")} ({fds.length} total)
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Recurring Deposits Paid
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {formatINR(totalRdDeposited)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pluralize(activeRds.length, "active RD")} ({rds.length} total)
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Loan Outstanding</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {formatINR(totalLoanOutstanding)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pluralize(activeLoans.length, "active loan")} ({allLoans.length}{" "}
            total)
          </p>
        </div>
      </div>

      {/* Section Filter Tabs */}
      <UnderlineTabs
        activeTab={sectionTab}
        onChange={setSectionTab}
        tabs={[
          {
            id: "all",
            label: "All Products",
            count: fds.length + rds.length + allLoans.length,
          },
          { id: "fd", label: "Fixed Deposits", count: fds.length },
          { id: "rd", label: "Recurring Deposits", count: rds.length },
          { id: "loans", label: "Loans & EMIs", count: allLoans.length },
        ]}
      />

      {/* PDF Password Formula Bar */}
      <div
        className={`flex items-start justify-between gap-2 rounded-lg border px-3.5 py-2 text-[11px] ${
          pdfNotice
            ? "border-blue-200 bg-blue-50 text-blue-900"
            : "border-slate-200 bg-white text-slate-600"
        }`}
      >
        <span className="flex items-start gap-1.5">
          <Lock size={13} className="mt-0.5 shrink-0 text-blue-900" />
          <span>
            <strong>Protected PDF Password:</strong> First 4 letters of your
            name in UPPERCASE (excluding Mr/Ms/Mrs) + DOB in{" "}
            <span className="font-mono font-semibold">DDMM</span> format (e.g.{" "}
            <span className="font-mono font-semibold">SONI1005</span>).
            {pdfNotice ? ` Downloaded ${pdfNotice}.` : ""}
          </span>
        </span>
        {pdfNotice && (
          <button
            type="button"
            onClick={() => setPdfNotice("")}
            className="shrink-0 font-medium text-blue-900 hover:underline"
          >
            Dismiss
          </button>
        )}
      </div>

      {/* Fixed Deposits Section */}
      {showFd && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Fixed Deposits ({fds.length})
            </h2>
          </div>
          {fds.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">
              No fixed deposits linked to your profile.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">FD Number / Opened</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">
                      Principal
                    </th>
                    <th className="px-4 py-2.5 whitespace-nowrap">
                      Rate / Tenure
                    </th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">
                      Maturity Value
                    </th>
                    <th className="px-4 py-2.5 whitespace-nowrap">
                      Maturity Date
                    </th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Auto-Renew</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">
                      Certificate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fds.map((fd) => {
                    const principal = (fd.principalPaise || 0) / 100;
                    const maturity = (fd.maturityAmountPaise || 0) / 100;
                    const interest = Math.max(0, maturity - principal);
                    const daysLeft = fd.maturityDate
                      ? Math.ceil(
                          (new Date(fd.maturityDate).getTime() - nowMs) / DAY_MS
                        )
                      : null;
                    const pdfKey = `fd-${fd._id}`;
                    return (
                      <tr key={fd._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <p className="font-mono text-xs font-semibold text-blue-900">
                            {fd.fdNumber}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Opened {formatDate(fd.openedAt || fd.createdAt)}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium tabular-nums whitespace-nowrap">
                          {formatINR(principal)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                          {fd.interestRate}% p.a. • {fd.tenureMonths}m
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">
                          <p className="font-semibold text-slate-900">
                            {formatINR(maturity)}
                          </p>
                          {interest > 0 && (
                            <p className="text-[11px] text-emerald-700">
                              +{formatINR(interest)} interest
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-700 whitespace-nowrap">
                          <p className="font-medium">
                            {formatDate(fd.maturityDate)}
                          </p>
                          {fd.status === "active" && daysLeft !== null && (
                            <p className="text-[11px] text-slate-500">
                              {daysLeft > 0
                                ? `${daysLeft} days left`
                                : "Matured"}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {fd.autoRenew ? "Yes" : "No"}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <StatusBadge status={fd.status} />
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={downloadingKey === pdfKey}
                            onClick={() =>
                              handleDownloadProtectedPdf({
                                key: pdfKey,
                                endpoint: `/portal/term-deposits/fd/${fd._id}/pdf`,
                                fileName: `FD_Certificate_${fd.fdNumber}.pdf`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-50 disabled:opacity-50"
                          >
                            <FileText size={12} />
                            {downloadingKey === pdfKey ? "PDF..." : "Download PDF"}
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
      )}

      {/* Recurring Deposits Section */}
      {showRd && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5">
            Recurring Deposits ({rds.length})
          </h2>
          {rds.length === 0 ? (
            <p className="text-xs text-slate-500 py-1">
              No recurring deposits linked to your profile.
            </p>
          ) : (
            <div className="space-y-3">
              {rds.map((rd) => {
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
                const nextInst = installments.find((i) => i.status !== "paid");
                const totalCount = rd.tenureMonths || installments.length || 1;
                const pct = Math.min(
                  100,
                  Math.round((paidCount / totalCount) * 100)
                );
                const pdfKey = `rd-${rd._id}`;

                return (
                  <div
                    key={rd._id}
                    className="rounded-lg border border-slate-200 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-mono text-sm font-semibold text-blue-900">
                            {rd.rdNumber}
                          </p>
                          <StatusBadge status={rd.status} />
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {rd.interestRate}% p.a. • {rd.tenureMonths}m • Matures{" "}
                          {formatDate(rd.maturityDate)}
                          {nextInst?.dueDate
                            ? ` • Next due ${formatDate(nextInst.dueDate)}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div>
                          <p className="text-[11px] text-slate-500">Monthly</p>
                          <p className="font-semibold tabular-nums">
                            {formatINR((rd.monthlyInstallmentPaise || 0) / 100)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-500">Deposited</p>
                          <p className="font-semibold tabular-nums text-slate-900">
                            {formatINR(depositedSoFar)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-500">Maturity</p>
                          <p className="font-bold tabular-nums">
                            {formatINR((rd.maturityAmountPaise || 0) / 100)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRdId((p) =>
                                p === rd._id ? null : rd._id
                              )
                            }
                            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-blue-900 hover:bg-slate-50"
                          >
                            {expandedRdId === rd._id
                              ? "Hide Installments"
                              : "Installment Schedule"}
                          </button>
                          <button
                            type="button"
                            disabled={downloadingKey === pdfKey}
                            onClick={() =>
                              handleDownloadProtectedPdf({
                                key: pdfKey,
                                endpoint: `/portal/term-deposits/rd/${rd._id}/pdf`,
                                fileName: `RD_Statement_${rd.rdNumber}.pdf`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                          >
                            <FileText size={12} />
                            {downloadingKey === pdfKey ? "PDF..." : "Download PDF"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span>
                          Progress: <strong>{paidCount}</strong> / {totalCount}{" "}
                          paid ({pct}%)
                        </span>
                        {missedCount > 0 && (
                          <span className="font-medium text-rose-600">
                            {missedCount} missed
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded bg-slate-100">
                        <div
                          className="h-full rounded bg-blue-900 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {expandedRdId === rd._id && installments.length > 0 && (
                      <div className="mt-2 border-t border-slate-200 pt-3 max-h-56 overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 uppercase">
                            <tr>
                              <th className="px-3 py-2">#</th>
                              <th className="px-3 py-2">Due Date</th>
                              <th className="px-3 py-2 text-right">Amount</th>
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
                                  {formatINR((inst.amountPaise || 0) / 100)}
                                </td>
                                <td className="px-3 py-1.5">
                                  <StatusBadge status={inst.status} />
                                </td>
                                <td className="px-3 py-1.5 text-slate-500">
                                  {inst.paidAt ? formatDate(inst.paidAt) : "-"}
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
      )}

      {/* Loans & EMI Schedules Section */}
      {showLoans && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Loans &amp; EMI Schedules ({allLoans.length})
            </h2>
            {allLoans.some((l) => l.status === "rejected") && (
              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showRejectedLoans}
                  onChange={(e) => setShowRejectedLoans(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Show rejected applications
              </label>
            )}
          </div>
          {allLoans.length === 0 ? (
            <p className="text-xs text-slate-500 py-1">
              No loans linked to your profile.
            </p>
          ) : (
            <div className="space-y-3">
              {allLoans
                .filter(
                  (loan) => showRejectedLoans || loan.status !== "rejected"
                )
                .map((loan) => {
                  const isDisbursed = loan.status === "disbursed";
                  const isClosed = loan.status === "closed";
                  const isRejected = loan.status === "rejected";
                  const schedule = Array.isArray(loan.emiSchedule)
                    ? loan.emiSchedule
                    : [];
                  const canShowSchedule =
                    (isDisbursed || isClosed) && schedule.length > 0;
                  const paidEmiCount = schedule.filter(
                    (i) => i.status === "paid"
                  ).length;
                  const overdueCount = schedule.filter(
                    (i) =>
                      i.status === "overdue" ||
                      (i.status !== "paid" &&
                        new Date(i.dueDate).getTime() < nowMs)
                  ).length;
                  const nextEmi = schedule.find((i) => i.status !== "paid");
                  const totalEmis =
                    schedule.length ||
                    loan.installmentsCount ||
                    loan.tenureMonths ||
                    1;
                  const emiPct = Math.min(
                    100,
                    Math.round((paidEmiCount / totalEmis) * 100)
                  );
                  const amountLabel =
                    isDisbursed || isClosed ? "Outstanding" : "Applied Amount";
                  const amountValue = isDisbursed
                    ? (loan.outstandingPrincipalPaise || 0) / 100
                    : isClosed
                      ? 0
                      : (loan.principalPaise || 0) / 100;
                  const pdfKey = `loan-${loan._id}`;

                  return (
                    <div
                      key={loan._id}
                      className={`rounded-lg border p-4 space-y-3 ${
                        isRejected
                          ? "border-slate-200 bg-slate-50/60"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-mono text-sm font-semibold text-blue-900">
                              {loan.loanNumber}
                            </p>
                            <StatusBadge status={loan.status} />
                            {isDisbursed && overdueCount > 0 && (
                              <StatusBadge
                                status="overdue"
                                label={`${overdueCount} Overdue`}
                              />
                            )}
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
                                : loan.repaymentFrequency === "fortnightly"
                                  ? "inst."
                                  : "m"}
                            {isDisbursed && nextEmi?.dueDate
                              ? ` • Next EMI due ${formatDate(nextEmi.dueDate)}`
                              : ""}
                          </p>
                          {isRejected && loan.rejectionReason && (
                            <p className="mt-1 text-xs text-rose-700">
                              Reason: {loan.rejectionReason}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-sm">
                          {(isDisbursed || isClosed) && (
                            <div>
                              <p className="text-[11px] text-slate-500">
                                Sanctioned
                              </p>
                              <p className="font-medium tabular-nums text-slate-700">
                                {formatINR((loan.principalPaise || 0) / 100)}
                              </p>
                            </div>
                          )}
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
                                {formatINR((loan.emiPaise || 0) / 100)}
                              </p>
                            </div>
                          )}
                          {canShowSchedule && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedLoanId((p) =>
                                    p === loan._id ? null : loan._id
                                  )
                                }
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-blue-900 hover:bg-slate-50"
                              >
                                {expandedLoanId === loan._id
                                  ? "Hide Schedule"
                                  : "EMI Schedule"}
                              </button>
                              <button
                                type="button"
                                disabled={downloadingKey === pdfKey}
                                onClick={() =>
                                  handleDownloadProtectedPdf({
                                    key: pdfKey,
                                    endpoint: `/portal/loans/${loan._id}/schedule/pdf`,
                                    fileName: `Loan_Schedule_${loan.loanNumber}.pdf`,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-md bg-blue-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                              >
                                <FileText size={12} />
                                {downloadingKey === pdfKey
                                  ? "PDF..."
                                  : "Download PDF"}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {canShowSchedule && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-slate-600">
                            <span>
                              Repayment Progress:{" "}
                              <strong>{paidEmiCount}</strong> / {totalEmis} EMIs
                              paid ({emiPct}%)
                            </span>
                            {nextEmi && isDisbursed && (
                              <span className="text-slate-500">
                                Next: #{nextEmi.installmentNumber} on{" "}
                                {formatDate(nextEmi.dueDate)}
                              </span>
                            )}
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded bg-slate-100">
                            <div
                              className="h-full rounded bg-blue-900 transition-all"
                              style={{ width: `${emiPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {canShowSchedule && expandedLoanId === loan._id && (
                        <div className="mt-2 border-t border-slate-200 pt-3 max-h-60 overflow-y-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 uppercase">
                              <tr>
                                <th className="px-3 py-2">#</th>
                                <th className="px-3 py-2">Due Date</th>
                                <th className="px-3 py-2 text-right">
                                  Principal
                                </th>
                                <th className="px-3 py-2 text-right">
                                  Interest
                                </th>
                                <th className="px-3 py-2 text-right">EMI</th>
                                <th className="px-3 py-2 text-right">Paid</th>
                                <th className="px-3 py-2">Paid On</th>
                                <th className="px-3 py-2">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {schedule.map((inst) => (
                                <tr key={inst.installmentNumber}>
                                  <td className="px-3 py-1.5 font-medium">
                                    #{inst.installmentNumber}
                                  </td>
                                  <td className="px-3 py-1.5 whitespace-nowrap">
                                    {formatDate(inst.dueDate)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums text-slate-600">
                                    {formatINR((inst.principalPaise || 0) / 100)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums text-slate-600">
                                    {formatINR((inst.interestPaise || 0) / 100)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-medium tabular-nums">
                                    {formatINR((inst.emiPaise || 0) / 100)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums">
                                    {formatINR(
                                      (inst.paidAmountPaise || 0) / 100
                                    )}
                                  </td>
                                  <td className="px-3 py-1.5 text-slate-500 whitespace-nowrap">
                                    {inst.paidAt ? formatDate(inst.paidAt) : "-"}
                                  </td>
                                  <td className="px-3 py-1.5">
                                    <StatusBadge status={inst.status} />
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
      )}
    </div>
  );
}
