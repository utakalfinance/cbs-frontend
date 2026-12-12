import { useCallback, useEffect, useState } from "react";
import { Clock, Plus } from "lucide-react";

import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";

import AccountTable from "../components/accounts/AccountTable";
import AccountForm from "../components/accounts/AccountForm";
import AccountDetails from "../components/accounts/AccountDetails";
import AccountModal from "../components/accounts/AccountModal";
import SavingsProductManager from "../components/accounts/SavingsProductManager";
import AccountsSummaryAndFilters from "../components/accounts/controls/AccountsSummaryAndFilters";
import AccountReviewAndReactivateCard from "../components/accounts/controls/AccountReviewAndReactivateCard";
import AccountNomineeAndLienCards from "../components/accounts/controls/AccountNomineeAndLienCards";
import AccountLifecycleCard from "../components/accounts/controls/AccountLifecycleCard";
import { EMPTY_SUMMARY } from "../components/accounts/controls/accountsPageUtils";
import { useAccountActions } from "../components/accounts/controls/useAccountActions";

export default function Accounts() {
  const { user } = useAuth();
  const { can } = usePermission();

  const [activeSection, setActiveSection] = useState("accounts");
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [accountType, setAccountType] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const canCreate = can("accounts.create");
  const canUpdate = can("accounts.update");
  const canApprove = can("accounts.approve");

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/accounts", {
        params: {
          page,
          limit: 10,
          search,
          status,
          accountType,
        },
      });

      setAccounts(response.data.data || []);
      setSummary(
        response.data.summary || {
          ...EMPTY_SUMMARY,
          total: response.data.pagination?.total ?? 0,
        }
      );
      setPagination(response.data.pagination || {});
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load accounts.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, accountType]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await api.get("/accounts", {
          params: {
            page,
            limit: 10,
            search,
            status,
            accountType,
          },
        });
        if (!cancelled) {
          setError("");
          setAccounts(response.data.data || []);
          setSummary(
            response.data.summary || {
              ...EMPTY_SUMMARY,
              total: response.data.pagination?.total ?? 0,
            }
          );
          setPagination(response.data.pagination || {});
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load accounts.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [page, search, status, accountType]);

  const actions = useAccountActions({
    canUpdate,
    fetchAccounts,
    setPage,
    setError,
    setMessage,
  });

  const isMakerSameAsCurrentUser =
    actions.selectedAccount?.createdBy &&
    user?._id &&
    String(
      actions.selectedAccount.createdBy._id || actions.selectedAccount.createdBy
    ) === String(user._id) &&
    user?.role !== "super_admin";

  const hasActiveFilters = Boolean(search || accountType || status);

  const clearFilters = () => {
    setSearch("");
    setAccountType("");
    setStatus("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Account Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage branch-scoped customer accounts, holds/liens, dormancy, and
            lifecycle controls.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canApprove && (
            <button
              onClick={actions.handleDormancyScan}
              disabled={actions.scanningDormancy}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              <Clock size={16} />
              {actions.scanningDormancy
                ? "Scanning..."
                : "Run Dormancy Scan"}
            </button>
          )}

          {canCreate && (
            <button
              onClick={() => {
                actions.setModal("create");
                actions.setSelectedAccount(null);
                setError("");
                actions.setModalError("");
                setMessage("");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus size={18} />
              Open New Account
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveSection("accounts")}
          className={`-mb-px border-b-2 px-4 py-2.5 text-sm transition-colors ${
            activeSection === "accounts"
              ? "border-blue-900 text-blue-900 font-semibold"
              : "border-transparent text-slate-500 font-medium hover:border-slate-300 hover:text-slate-900"
          }`}
        >
          Customer Accounts
        </button>
        <button
          type="button"
          onClick={() => setActiveSection("products")}
          className={`-mb-px border-b-2 px-4 py-2.5 text-sm transition-colors ${
            activeSection === "products"
              ? "border-blue-900 text-blue-900 font-semibold"
              : "border-transparent text-slate-500 font-medium hover:border-slate-300 hover:text-slate-900"
          }`}
        >
          Account Schemes / Products
        </button>
      </div>

      {activeSection === "products" ? (
        <SavingsProductManager />
      ) : (
        <>
          {message && (
            <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <AccountsSummaryAndFilters
            summary={summary}
            status={status}
            accountType={accountType}
            search={search}
            hasActiveFilters={hasActiveFilters}
            onSelectAll={() => {
              setStatus("");
              setAccountType("");
              setPage(1);
            }}
            onToggleStatus={(target) => {
              setStatus((prev) => (prev === target ? "" : target));
              setPage(1);
            }}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onAccountTypeChange={(val) => {
              setAccountType(val);
              setPage(1);
            }}
            onStatusChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
            onClearFilters={clearFilters}
            onRefresh={fetchAccounts}
          >
            {loading ? (
              <div className="p-12 text-center text-gray-500">
                Loading accounts...
              </div>
            ) : (
              <AccountTable accounts={accounts} onView={actions.openDetails} />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3.5">
              <p className="text-xs sm:text-sm text-slate-500">
                Showing{" "}
                <span className="font-medium text-slate-700 tabular-nums">
                  {accounts.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-slate-700 tabular-nums">
                  {pagination.total ?? 0}
                </span>{" "}
                accounts • Page{" "}
                <span className="font-medium text-slate-700 tabular-nums">
                  {pagination.page ?? page}
                </span>{" "}
                of{" "}
                <span className="font-medium text-slate-700 tabular-nums">
                  {pagination.totalPages ?? 1}
                </span>
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  disabled={loading || page >= (pagination.totalPages || 1)}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </AccountsSummaryAndFilters>
        </>
      )}

      {actions.modal && (
        <AccountModal
          maxWidth={actions.modal === "view" ? "max-w-4xl" : "max-w-3xl"}
          title={
            actions.modal === "create"
              ? "Open New Account"
              : "Account Details"
          }
          subtitle={
            actions.modal === "create"
              ? "Select an approved KYC-verified customer, account type/scheme, services, and optional initial funding."
              : `${actions.selectedAccount?.accountNumber || "Account"}${actions.selectedAccount?.customer?.fullName ? ` • ${actions.selectedAccount.customer.fullName}` : ""}`
          }
          onClose={() => {
            actions.setModal(null);
            actions.setSelectedAccount(null);
            actions.setActionReason("");
            actions.setModalError("");
          }}
        >
          {actions.modal === "create" ? (
            <AccountForm
              onSubmit={actions.handleCreate}
              onCancel={() => {
                actions.setModal(null);
                actions.setModalError("");
              }}
              loading={actions.saving}
              serverError={actions.modalError}
            />
          ) : (
            <div className="space-y-4">
              {actions.modalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {actions.modalError}
                </div>
              )}

              {actions.loadingDetails && (
                <p className="text-xs text-gray-500">
                  Refreshing full account details...
                </p>
              )}

              <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs">
                <AccountDetails
                  account={actions.selectedAccount}
                  onRefreshAccount={async (acc) => {
                    await Promise.all([
                      fetchAccounts(),
                      actions.openDetails(acc || actions.selectedAccount),
                    ]);
                  }}
                />
              </div>

              {!["savings", "current"].includes(
                actions.selectedAccount?.accountType
              ) && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                  Fixed Deposit and Recurring Deposit accounts are governed by
                  the Term Deposits module and cannot be modified here.
                </div>
              )}

              <AccountReviewAndReactivateCard
                selectedAccount={actions.selectedAccount}
                canApprove={canApprove}
                isMakerSameAsCurrentUser={isMakerSameAsCurrentUser}
                actionReason={actions.actionReason}
                onActionReasonChange={actions.setActionReason}
                saving={actions.saving}
                onApproveOrReject={actions.handleApproveOrReject}
                onReactivate={actions.handleReactivate}
              />

              <AccountNomineeAndLienCards
                selectedAccount={actions.selectedAccount}
                canUpdate={canUpdate}
                saving={actions.saving}
                showNomineeEditor={actions.showNomineeEditor}
                onToggleNomineeEditor={() =>
                  actions.setShowNomineeEditor((prev) => !prev)
                }
                nomineeOptOutEdit={actions.nomineeOptOutEdit}
                onNomineeOptOutChange={actions.setNomineeOptOutEdit}
                nomineeEdit={actions.nomineeEdit}
                onNomineeEditChange={(field, value) =>
                  actions.setNomineeEdit((p) => ({ ...p, [field]: value }))
                }
                nomineeReason={actions.nomineeReason}
                onNomineeReasonChange={actions.setNomineeReason}
                onNomineeSave={actions.handleNomineeSave}
                lienAmountInput={actions.lienAmountInput}
                onLienAmountChange={actions.setLienAmountInput}
                lienReasonInput={actions.lienReasonInput}
                onLienReasonChange={actions.setLienReasonInput}
                onLienUpdate={actions.handleLienUpdate}
              />

              <AccountLifecycleCard
                selectedAccount={actions.selectedAccount}
                canUpdate={canUpdate}
                saving={actions.saving}
                actionReason={actions.actionReason}
                onActionReasonChange={actions.setActionReason}
                freezeType={actions.freezeType}
                onFreezeTypeChange={actions.setFreezeType}
                onStatusChange={actions.handleStatusChange}
                settlementMode={actions.settlementMode}
                onSettlementModeChange={actions.setSettlementMode}
                targetAccountId={actions.targetAccountId}
                onTargetAccountIdChange={actions.setTargetAccountId}
                activeTransferTargets={actions.activeTransferTargets}
                onCloseAndSettle={actions.handleCloseAndSettle}
              />
            </div>
          )}
        </AccountModal>
      )}
    </div>
  );
}
