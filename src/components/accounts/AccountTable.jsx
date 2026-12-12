import { useMemo } from "react";
import { Eye } from "lucide-react";
import SortHeader from "../common/SortHeader";
import StatusBadge from "../common/StatusBadge";
import useTableSort from "../../hooks/useTableSort";
import { formatDate, formatINR as formatBalance } from "../../utils/formatters";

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

export default function AccountTable({ accounts, onView }) {
  const sortAccessors = useMemo(
    () => ({
      accountNumber: (a) => a.accountNumber || "",
      customer: (a) => a.customer?.fullName || "",
      balance: (a) => Number(a.balance ?? 0),
      status: (a) => a.status || "",
      openedAt: (a) => (a.openedAt ? new Date(a.openedAt).getTime() : 0),
    }),
    []
  );

  const { sortedRows, sortBy, sortDir, onSort } = useTableSort(
    accounts,
    sortAccessors
  );

  if (!accounts.length) {
    return (
      <div className="py-12 text-center text-xs text-slate-500">
        No accounts match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-2.5">
              <SortHeader
                label="Account Number"
                field="accountNumber"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5">
              <SortHeader
                label="Customer"
                field="customer"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5">Branch</th>
            <th className="px-4 py-2.5">Account Type</th>
            <th className="px-4 py-2.5 text-right">
              <SortHeader
                label="Balance"
                field="balance"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
                align="right"
              />
            </th>
            <th className="px-4 py-2.5">
              <SortHeader
                label="Status"
                field="status"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5">
              <SortHeader
                label="Opened On"
                field="openedAt"
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={onSort}
              />
            </th>
            <th className="px-4 py-2.5 text-right">Action</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {sortedRows.map((account) => {
            const hasHoldOrLien =
              (account.pendingHoldPaise || 0) > 0 ||
              (account.unclearedChequePaise || 0) > 0 ||
              (account.lienAmountPaise || 0) > 0;

            return (
              <tr
                key={account._id}
                className="hover:bg-slate-50/80 transition-colors"
              >
                <td className="px-4 py-2.5 align-top">
                  <button
                    type="button"
                    onClick={() => onView(account)}
                    className="font-mono text-xs font-semibold text-blue-900 hover:underline tabular-nums"
                  >
                    {account.accountNumber}
                  </button>
                </td>

                <td className="px-4 py-2.5 align-top">
                  <p className="font-medium text-slate-900">
                    {account.customer?.fullName || (
                      <span className="text-red-700">Missing Customer Profile</span>
                    )}
                  </p>
                  {account.customer?.customerCode && (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      {account.customer.customerCode}
                    </p>
                  )}
                </td>

                <td className="px-4 py-2.5 align-top text-xs">
                  {account.branch?.branchCode ? (
                    <div>
                      <p className="font-mono font-semibold text-slate-800">
                        {account.branch.branchCode}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {account.branch.branchName}
                      </p>
                    </div>
                  ) : (
                    <span className="text-slate-400">Unassigned</span>
                  )}
                </td>

                <td className="px-4 py-2.5 align-top">
                  <p className="font-medium text-slate-800">
                    {accountLabels[account.accountType] || account.accountType}
                  </p>
                  {account.savingsProduct?.productCode && (
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {account.savingsProduct.productName} (
                      {account.savingsProduct.productCode})
                    </p>
                  )}
                </td>

                <td className="px-4 py-2.5 align-top text-right">
                  <p className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatBalance(account.balance ?? 0)}
                  </p>
                  {hasHoldOrLien && (
                    <p className="mt-0.5 font-mono text-[11px] text-amber-700 tabular-nums">
                      Avail: {formatBalance(account.availableBalance ?? 0)}
                    </p>
                  )}
                </td>

                <td className="px-4 py-2.5 align-top">
                  <div className="flex flex-col items-start gap-1">
                    <StatusBadge status={account.status} />
                    {account.status === "frozen" && account.freezeType && (
                      <span className="text-[11px] font-medium text-blue-800">
                        {freezeLabels[account.freezeType] || account.freezeType}
                      </span>
                    )}
                  </div>
                </td>

                <td className="px-4 py-2.5 align-top font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                  {formatDate(account.openedAt)}
                </td>

                <td className="px-4 py-2.5 align-top text-right">
                  <button
                    type="button"
                    onClick={() => onView(account)}
                    title="View account details"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                  >
                    <Eye size={13} />
                    <span>View</span>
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
