import { AlertTriangle, Search, Wallet } from "lucide-react";
import { formatBalance } from "./withdrawalFormUtils";

export default function SourceAccountSelector({
  selectedAccount,
  customerInfo,
  balanceInfo,
  loadingBalance,
  userBranchCode,
  isNonHomeCash,
  exceedsWithdrawable,
  exceedsDailyLimit,
  withdrawableLimit,
  remainingDailyLimit,
  accountQuery,
  searchingAccounts,
  accounts,
  accountsTotal = 0,
  onClearSelectedAccount,
  onAccountQueryChange,
  onSelectAccount,
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Source Account (Search by Account #, Name, or CIF)
      </label>

      {selectedAccount ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Wallet size={15} className="text-blue-900" />
                <span className="font-mono text-sm font-bold text-gray-900">
                  {selectedAccount.accountNumber}
                </span>
                <span className="rounded-full bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-medium text-blue-900 capitalize">
                  {balanceInfo?.savingsProduct?.productName ||
                    selectedAccount.savingsProduct?.productName ||
                    selectedAccount.accountType}
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 capitalize">
                  {selectedAccount.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-700">
                Holder:{" "}
                <span className="font-semibold">
                  {customerInfo?.fullName || "Unlinked Customer"}
                </span>{" "}
                ({customerInfo?.customerCode || "—"}) • Branch:{" "}
                <span className="font-mono">
                  {balanceInfo?.branch?.branchCode ||
                    selectedAccount.branch?.branchCode ||
                    "—"}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={onClearSelectedAccount}
              className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
            >
              Change
            </button>
          </div>

          {loadingBalance ? (
            <p className="text-xs text-gray-500">
              Fetching withdrawable balance &amp; daily limits...
            </p>
          ) : (
            balanceInfo && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg bg-white border border-blue-100 p-2.5 text-xs">
                <div>
                  <p className="text-[11px] text-gray-500">Ledger Balance</p>
                  <p className="font-semibold text-gray-900 tabular-nums">
                    {formatBalance(balanceInfo.balance)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-500">Holds / Min Bal</p>
                  <p className="font-medium text-amber-800 tabular-nums">
                    {formatBalance(
                      (balanceInfo.pendingHold || 0) +
                        (balanceInfo.unclearedCheque || 0) +
                        (balanceInfo.lienAmount || 0) +
                        (balanceInfo.minimumBalance || 0)
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-500">Withdrawable</p>
                  <p className="font-bold text-emerald-700 tabular-nums">
                    {formatBalance(balanceInfo.withdrawableBalance)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-500">Daily Limit Left</p>
                  <p className="font-semibold text-blue-900 tabular-nums">
                    {formatBalance(balanceInfo.remainingDailyWithdrawal)}
                  </p>
                </div>
              </div>
            )
          )}

          {isNonHomeCash && (
            <div className="flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs text-amber-900">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                Non-Home Branch Cash Payout ({userBranchCode} vs{" "}
                {balanceInfo.branch.branchCode}): verify ID carefully.
              </span>
            </div>
          )}

          {exceedsWithdrawable && (
            <div className="flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs text-red-800">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                Requested amount exceeds Net Withdrawable Balance (
                {formatBalance(withdrawableLimit)}).
              </span>
            </div>
          )}

          {!exceedsWithdrawable && exceedsDailyLimit && (
            <div className="flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs text-red-800">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                Requested amount exceeds remaining daily withdrawal limit (
                {formatBalance(remainingDailyLimit)}).
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              value={accountQuery}
              onChange={(e) => onAccountQueryChange(e.target.value)}
              placeholder="Type account number (KNB...), customer name, or CIF..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>

          {accountQuery.trim().length < 2 ? (
            <p className="text-[11px] text-slate-500">
              Enter at least 2 characters (account number, customer name, or CIF) to search operative Savings/Current accounts.
            </p>
          ) : (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100 bg-white">
              {searchingAccounts ? (
                <p className="p-3 text-xs text-gray-500">Searching accounts...</p>
              ) : accounts.length === 0 ? (
                <p className="p-3 text-xs text-gray-500">
                  No debit-eligible operative accounts matched &ldquo;{accountQuery.trim()}&rdquo;.
                </p>
              ) : (
                <>
                  {accounts.map((account) => (
                    <button
                      key={account._id}
                      type="button"
                      onClick={() => onSelectAccount(account)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-blue-50"
                    >
                      <div>
                        <span className="font-mono font-semibold text-gray-900">
                          {account.accountNumber}
                        </span>{" "}
                        <span className="text-gray-700">
                          — {account.customer?.fullName || "Unlinked Customer"}
                        </span>
                        <div className="text-[11px] text-gray-500 capitalize">
                          {account.accountType} • Branch{" "}
                          {account.branch?.branchCode || "—"} • {account.status}
                        </div>
                      </div>
                      <span className="font-semibold text-gray-900 tabular-nums">
                        {formatBalance(account.balance ?? 0)}
                      </span>
                    </button>
                  ))}
                  {accountsTotal > accounts.length && (
                    <p className="bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
                      Showing top {accounts.length} of {accountsTotal} matching accounts — type more to refine.
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
