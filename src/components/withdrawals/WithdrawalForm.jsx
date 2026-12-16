import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import api from "../../lib/api";
import { amountToIndianWords } from "../../utils/numberToWords";
import SourceAccountSelector from "./form/SourceAccountSelector";
import WithdrawalComplianceAndDenoms from "./form/WithdrawalComplianceAndDenoms";
import PayeeAndInstrumentFields from "./form/PayeeAndInstrumentFields";
import {
  DENOMINATIONS,
  INITIAL_WITHDRAWAL_FORM,
  buildWithdrawalPayload,
  createIdempotencyKey,
  createInitialDenominations,
} from "./form/withdrawalFormUtils";

export default function WithdrawalForm({ onSuccess, onCancel }) {
  const { user } = useAuth();
  const [form, setForm] = useState(INITIAL_WITHDRAWAL_FORM);
  const [denominations, setDenominations] = useState(createInitialDenominations);
  const [showDenomTally, setShowDenomTally] = useState(false);

  const [accountQuery, setAccountQuery] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [accountsTotal, setAccountsTotal] = useState(0);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [balanceInfo, setBalanceInfo] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [searchingAccounts, setSearchingAccounts] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  useEffect(() => {
    const trimmed = accountQuery.trim();
    if (trimmed.length < 2) {
      return undefined;
    }

    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const response = await api.get("/accounts", {
          params: {
            search: trimmed,
            page: 1,
            limit: 20,
          },
        });
        if (!ignore) {
          const rows = (response.data.data || []).filter(
            (acc) =>
              ["savings", "current"].includes(acc.accountType) &&
              !["pending", "rejected", "closed", "dormant"].includes(
                acc.status
              ) && !(acc.status === "frozen" && acc.freezeType !== "credit_freeze")
          );
          setAccounts(rows);
          setAccountsTotal(response.data?.pagination?.total ?? rows.length);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to search accounts");
        }
      } finally {
        if (!ignore) {
          setSearchingAccounts(false);
        }
      }
    }, 220);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [accountQuery]);

  const numericAmount = Number(form.amount) || 0;
  const amountWords = useMemo(
    () => (numericAmount > 0 ? amountToIndianWords(numericAmount) : ""),
    [numericAmount]
  );

  const denominationEntries = useMemo(
    () =>
      DENOMINATIONS.map((denomination) => ({
        denomination,
        count: Math.max(
          0,
          Number.parseInt(denominations[denomination], 10) || 0
        ),
      })),
    [denominations]
  );

  const tallyTotal = useMemo(
    () =>
      denominationEntries.reduce(
        (sum, item) => sum + item.denomination * item.count,
        0
      ),
    [denominationEntries]
  );

  const hasDenomInput = denominationEntries.some((item) => item.count > 0);
  const tallyMatches =
    !hasDenomInput ||
    Math.round(tallyTotal * 100) === Math.round(numericAmount * 100);

  const customerInfo = balanceInfo?.customer || selectedAccount?.customer;
  const hasCustomerPan = Boolean(customerInfo?.panMasked);
  const requiresPanCompliance =
    form.withdrawalMode === "cash" && numericAmount >= 50000;
  const needsSignatureCheck =
    form.withdrawalMode === "cash" || form.withdrawalMode === "cheque";

  const withdrawableLimit =
    balanceInfo?.withdrawableBalance ?? selectedAccount?.balance ?? 0;
  const remainingDailyLimit =
    balanceInfo?.remainingDailyWithdrawal ?? Infinity;
  const exceedsWithdrawable =
    Boolean(balanceInfo) && numericAmount > withdrawableLimit;
  const exceedsDailyLimit =
    Boolean(balanceInfo) && numericAmount > remainingDailyLimit;
  const isNonHomeCash =
    form.withdrawalMode === "cash" &&
    Boolean(user?.branchCode) &&
    Boolean(balanceInfo?.branch?.branchCode) &&
    user.branchCode !== balanceInfo.branch.branchCode;

  const handleSelectAccount = async (account) => {
    setSelectedAccount(account);
    setBalanceInfo(null);
    setLoadingBalance(true);
    setError("");
    const custPan = account.customer?.panMasked;
    setForm((prev) => ({
      ...prev,
      accountId: account._id,
      signatureVerified: false,
      payeeName: prev.isThirdParty
        ? prev.payeeName
        : account.customer?.fullName || "",
      panDeclaration: custPan ? "pan_on_file" : "pan_provided",
    }));

    try {
      const { data } = await api.get(`/accounts/${account._id}/balance`);
      setBalanceInfo(data.data || null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to verify withdrawable balance"
      );
    } finally {
      setLoadingBalance(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "isThirdParty") {
      setForm((prev) => ({
        ...prev,
        isThirdParty: checked,
        payeeName: checked ? "" : customerInfo?.fullName || "",
        chequeBearerType: checked ? "bearer" : "self",
      }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleDenominationChange = (denom, value) => {
    const clean =
      value === ""
        ? ""
        : String(Math.max(0, Number.parseInt(value, 10) || 0));
    setDenominations((prev) => ({ ...prev, [denom]: clean }));
  };

  const handleSyncTallyToAmount = () => {
    if (tallyTotal > 0) {
      setForm((prev) => ({ ...prev, amount: tallyTotal.toFixed(2) }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const result = buildWithdrawalPayload({
      form,
      needsSignatureCheck,
      hasDenomInput,
      tallyMatches,
      tallyTotal,
      numericAmount,
      denominationEntries,
      requiresPanCompliance,
    });

    if (result.error) {
      setError(result.error);
      return;
    }

    try {
      setSubmitting(true);

      const response = await api.post("/withdrawals", result.payload, {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      });

      setForm(INITIAL_WITHDRAWAL_FORM);
      setDenominations(createInitialDenominations());
      setSelectedAccount(null);
      setBalanceInfo(null);
      setIdempotencyKey(createIdempotencyKey());
      onSuccess?.(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create withdrawal request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 max-h-[75vh] overflow-y-auto pr-1"
    >
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <SourceAccountSelector
        selectedAccount={selectedAccount}
        customerInfo={customerInfo}
        balanceInfo={balanceInfo}
        loadingBalance={loadingBalance}
        userBranchCode={user?.branchCode}
        isNonHomeCash={isNonHomeCash}
        exceedsWithdrawable={exceedsWithdrawable}
        exceedsDailyLimit={exceedsDailyLimit}
        withdrawableLimit={withdrawableLimit}
        remainingDailyLimit={remainingDailyLimit}
        accountQuery={accountQuery}
        searchingAccounts={searchingAccounts}
        accounts={accounts}
        accountsTotal={accountsTotal}
        onClearSelectedAccount={() => {
          setSelectedAccount(null);
          setBalanceInfo(null);
          setForm((prev) => ({
            ...prev,
            accountId: "",
            signatureVerified: false,
          }));
        }}
        onAccountQueryChange={(val) => {
          setAccountQuery(val);
          if (val.trim().length >= 2) {
            setSearchingAccounts(true);
          } else {
            setSearchingAccounts(false);
            setAccounts([]);
            setAccountsTotal(0);
          }
        }}
        onSelectAccount={handleSelectAccount}
      />

      {/* Mode & Amount */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Withdrawal Mode
          </label>
          <select
            name="withdrawalMode"
            value={form.withdrawalMode}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          >
            <option value="cash">Cash Withdrawal (GL 1001)</option>
            <option value="cheque">Cheque Withdrawal (GL 1002)</option>
            <option value="transfer">
              DD / Banker&apos;s Cheque / Bank Payout
            </option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Amount (INR)
          </label>
          <input
            type="number"
            name="amount"
            value={form.amount}
            onChange={handleChange}
            min="0.01"
            step="0.01"
            required
            placeholder="0.00"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm font-semibold tabular-nums"
          />
          {amountWords && (
            <p className="mt-1 text-[11px] text-blue-800 font-medium">
              {amountWords}
            </p>
          )}
        </div>
      </div>

      <WithdrawalComplianceAndDenoms
        selectedAccount={selectedAccount}
        needsSignatureCheck={needsSignatureCheck}
        balanceInfo={balanceInfo}
        form={form}
        onChange={handleChange}
        showDenomTally={showDenomTally}
        onToggleDenomTally={() => setShowDenomTally((prev) => !prev)}
        hasDenomInput={hasDenomInput}
        tallyMatches={tallyMatches}
        tallyTotal={tallyTotal}
        numericAmount={numericAmount}
        onSyncTallyToAmount={handleSyncTallyToAmount}
        denominations={denominations}
        onDenominationChange={handleDenominationChange}
        requiresPanCompliance={requiresPanCompliance}
        hasCustomerPan={hasCustomerPan}
        customerInfo={customerInfo}
      />

      <PayeeAndInstrumentFields
        form={form}
        needsSignatureCheck={needsSignatureCheck}
        onChange={handleChange}
      />

      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">
          Remarks
        </label>
        <textarea
          name="remarks"
          value={form.remarks}
          onChange={handleChange}
          maxLength={250}
          rows={2}
          placeholder="Withdrawal purpose or slip remarks"
          className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={
            submitting ||
            !form.accountId ||
            exceedsWithdrawable ||
            exceedsDailyLimit
          }
          className="rounded-md bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Withdrawal"}
        </button>
      </div>
    </form>
  );
}
