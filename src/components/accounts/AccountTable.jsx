import { Eye } from "lucide-react";

const STATUS_STYLE = {
  pending: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  active: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  inactive: {
    pill: "bg-yellow-50 text-yellow-800 border-yellow-200",
    dot: "bg-yellow-500",
  },
  dormant: {
    pill: "bg-orange-50 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
  },
  rejected: {
    pill: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  frozen: {
    pill: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
  },
  closed: {
    pill: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  },
};

const freezeLabels = {
  debit_freeze: "Debit Freeze",
  credit_freeze: "Credit Freeze",
  total_freeze: "Total Freeze",
};

const accountLabels = {
  savings: "Savings",
  current: "Current",
  fixed_deposit: "Fixed Deposit",
  recurring_deposit: "Recurring Deposit",
};

const formatBalance = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

export default function AccountTable({ accounts, onView }) {
  if (!accounts.length) {
    return (
      <div className="py-14 text-center text-sm text-slate-500">
        No accounts match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">Account Number</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Branch</th>
            <th className="px-4 py-3">Account Type</th>
            <th className="px-4 py-3 text-right">Balance</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Opened On</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {accounts.map((account) => {
            const hasHoldOrLien =
              (account.pendingHoldPaise || 0) > 0 ||
              (account.unclearedChequePaise || 0) > 0 ||
              (account.lienAmountPaise || 0) > 0;
            const statusStyle =
              STATUS_STYLE[account.status] || STATUS_STYLE.closed;

            return (
              <tr
                key={account._id}
                className="hover:bg-slate-50/80 transition-colors"
              >
                <td className="px-4 py-3.5 align-top">
                  <button
                    type="button"
                    onClick={() => onView(account)}
                    className="font-mono text-xs font-semibold text-blue-900 hover:underline tabular-nums"
                  >
                    {account.accountNumber}
                  </button>
                </td>

                <td className="px-4 py-3.5 align-top">
                  <p className="font-medium text-gray-900">
                    {account.customer?.fullName || (
                      <span className="text-red-600">Missing Customer Profile</span>
                    )}
                  </p>
                  {account.customer?.customerCode && (
                    <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      {account.customer.customerCode}
                    </p>
                  )}
                </td>

                <td className="px-4 py-3.5 align-top text-xs">
                  {account.branch?.branchCode ? (
                    <div>
                      <p className="font-mono font-semibold text-slate-800">
                        {account.branch.branchCode}
                      </p>
                      <p className="text-slate-500">
                        {account.branch.branchName}
                      </p>
                    </div>
                  ) : (
                    <span className="text-slate-400">Unassigned</span>
                  )}
                </td>

                <td className="px-4 py-3.5 align-top">
                  <p className="font-medium text-gray-800">
                    {accountLabels[account.accountType] || account.accountType}
                  </p>
                  {account.savingsProduct?.productCode && (
                    <p className="mt-0.5 text-xs text-blue-800">
                      {account.savingsProduct.productName} (
                      {account.savingsProduct.productCode})
                    </p>
                  )}
                </td>

                <td className="px-4 py-3.5 align-top text-right">
                  <p className="font-mono font-semibold text-gray-900 tabular-nums">
                    {formatBalance(account.balance ?? 0)}
                  </p>
                  {hasHoldOrLien && (
                    <p className="mt-0.5 font-mono text-xs text-amber-700 tabular-nums">
                      Avail: {formatBalance(account.availableBalance ?? 0)}
                    </p>
                  )}
                </td>

                <td className="px-4 py-3.5 align-top">
                  <div className="flex flex-col items-start gap-1">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyle.pill}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                      />
                      {account.status}
                    </span>
                    {account.status === "frozen" && account.freezeType && (
                      <span className="text-[11px] font-medium text-blue-700">
                        {freezeLabels[account.freezeType] || account.freezeType}
                      </span>
                    )}
                  </div>
                </td>

                <td className="px-4 py-3.5 align-top font-mono text-xs text-slate-600 tabular-nums">
                  {account.openedAt
                    ? new Date(account.openedAt).toLocaleDateString("en-IN")
                    : "-"}
                </td>

                <td className="px-4 py-3.5 align-top text-right">
                  <button
                    type="button"
                    onClick={() => onView(account)}
                    title="View account details"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-blue-800 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                  >
                    <Eye size={15} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
