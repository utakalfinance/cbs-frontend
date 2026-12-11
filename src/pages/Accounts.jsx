import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Wallet,
  Clock,
  CheckCircle,
  ShieldAlert,
  RefreshCw,
  X,
} from "lucide-react";

import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import usePermission from "../hooks/usePermission";

import AccountTable from "../components/accounts/AccountTable";
import AccountForm from "../components/accounts/AccountForm";
import AccountDetails from "../components/accounts/AccountDetails";
import AccountModal from "../components/accounts/AccountModal";
import SavingsProductManager from "../components/accounts/SavingsProductManager";

export default function Accounts() {
  const { user } = useAuth();
  const { can } = usePermission();

  const [activeSection, setActiveSection] = useState("accounts");
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    active: 0,
    inactive: 0,
    dormant: 0,
    frozen: 0,
    closed: 0,
    rejected: 0,
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [accountType, setAccountType] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanningDormancy, setScanningDormancy] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [message, setMessage] = useState("");

  const [modal, setModal] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [actionReason, setActionReason] = useState("");
  const [freezeType, setFreezeType] = useState("total_freeze");

  // Lien state
  const [lienAmountInput, setLienAmountInput] = useState("");
  const [lienReasonInput, setLienReasonInput] = useState("");

  // Close & settle state
  const [settlementMode, setSettlementMode] = useState("cash");
  const [targetAccountId, setTargetAccountId] = useState("");
  const [activeTransferTargets, setActiveTransferTargets] = useState([]);

  // Nominee editor state
  const [showNomineeEditor, setShowNomineeEditor] = useState(false);
  const [nomineeOptOutEdit, setNomineeOptOutEdit] = useState(false);
  const [nomineeEdit, setNomineeEdit] = useState({
    name: "",
    relationship: "",
    dateOfBirth: "",
    mobile: "",
    address: "",
    guardianName: "",
    guardianRelationship: "",
  });
  const [nomineeReason, setNomineeReason] = useState("");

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
          total: response.data.pagination?.total ?? 0,
          pending: 0,
          active: 0,
          inactive: 0,
          dormant: 0,
          frozen: 0,
          closed: 0,
          rejected: 0,
        }
      );
      setPagination(response.data.pagination || {});
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load accounts."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, accountType]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleCreate = async (form) => {
    setSaving(true);
    setModalError("");

    try {
      await api.post("/accounts", form, {
        headers: form.idempotencyKey
          ? { "Idempotency-Key": form.idempotencyKey }
          : undefined,
      });

      setModal(null);
      setModalError("");
      setMessage("Account application created successfully.");
      setPage(1);
      await fetchAccounts();
    } catch (err) {
      setModalError(
        err.response?.data?.message ||
        "Unable to create account."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDormancyScan = async () => {
    const confirmed = window.confirm(
      "Scan savings accounts for 12-month inactivity and 24-month dormancy?"
    );
    if (!confirmed) return;

    setScanningDormancy(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post("/accounts/dormancy-scan");
      setMessage(response.data?.message || "Dormancy scan completed.");
      await fetchAccounts();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to run dormancy scan."
      );
    } finally {
      setScanningDormancy(false);
    }
  };

  const formatNotificationNote = (notification) => {
    if (!notification) return "";
    if (notification.delivered) {
      return notification.mandatoryOverride
        ? " (Mandatory security email sent to customer.)"
        : " (Email notification sent to customer.)";
    }
    if (notification.reason === "communication_preference_sms") {
      return " (Email skipped: customer prefers SMS only.)";
    }
    if (notification.reason === "communication_preference_none") {
      return " (Email skipped: customer opted out of alerts.)";
    }
    if (notification.reason === "no_email_on_file") {
      return " (Email skipped: no email on file.)";
    }
    return "";
  };

  const handleApproveOrReject = async (decision) => {
    if (!selectedAccount) return;

    if (decision === "reject" && actionReason.trim().length < 5) {
      setModalError("Please enter a rejection reason (at least 5 characters).");
      return;
    }

    const confirmed = window.confirm(
      decision === "approve"
        ? `Approve and activate account ${selectedAccount.accountNumber}?`
        : `Reject account application ${selectedAccount.accountNumber}?`
    );
    if (!confirmed) return;

    setSaving(true);
    setModalError("");

    try {
      const response = await api.patch(
        `/accounts/${selectedAccount._id}/${decision}`,
        {
          reason: actionReason.trim() || undefined,
        }
      );

      setMessage(
        `${
          decision === "approve"
            ? "Account approved and activated successfully."
            : "Account application rejected."
        }${formatNotificationNote(response.data?.notification)}`
      );
      setModal(null);
      setSelectedAccount(null);
      setActionReason("");
      await fetchAccounts();
    } catch (err) {
      setModalError(
        err.response?.data?.message ||
        `Unable to ${decision} account.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReactivate = async () => {
    if (!selectedAccount) return;

    if (actionReason.trim().length < 5) {
      setModalError("Please provide a reactivation reason (at least 5 characters).");
      return;
    }

    const confirmed = window.confirm(
      `Reactivate ${selectedAccount.status} account ${selectedAccount.accountNumber}?`
    );
    if (!confirmed) return;

    setSaving(true);
    setModalError("");

    try {
      const response = await api.patch(
        `/accounts/${selectedAccount._id}/reactivate`,
        {
          reason: actionReason.trim(),
        }
      );

      setMessage(
        `Account reactivated successfully.${formatNotificationNote(response.data?.notification)}`
      );
      setModal(null);
      setSelectedAccount(null);
      setActionReason("");
      await fetchAccounts();
    } catch (err) {
      setModalError(
        err.response?.data?.message || "Unable to reactivate account."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLienUpdate = async (overrideAmount = null) => {
    if (!selectedAccount) return;

    const amountToUse = overrideAmount !== null ? overrideAmount : lienAmountInput;
    if (amountToUse === "" || Number(amountToUse) < 0) {
      setModalError("Please enter a valid non-negative lien amount.");
      return;
    }

    const reasonToUse =
      overrideAmount === 0 && lienReasonInput.trim().length < 5
        ? "Lien released by authorized staff"
        : lienReasonInput.trim();

    if (reasonToUse.length < 5) {
      setModalError("Please provide a lien reason (at least 5 characters).");
      return;
    }

    setSaving(true);
    setModalError("");

    try {
      const response = await api.patch(`/accounts/${selectedAccount._id}/lien`, {
        lienAmount: Number(amountToUse),
        reason: reasonToUse,
      });
      setSelectedAccount(response.data?.data || selectedAccount);
      setLienAmountInput(String(response.data?.data?.lienAmount ?? amountToUse));
      setLienReasonInput("");
      setMessage(response.data?.message || "Account lien updated.");
      await fetchAccounts();
    } catch (err) {
      setModalError(
        err.response?.data?.message || "Unable to update account lien."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCloseAndSettle = async () => {
    if (!selectedAccount) return;

    if (actionReason.trim().length < 5) {
      setModalError("Please provide a closure reason (at least 5 characters).");
      return;
    }

    if (settlementMode === "transfer" && !targetAccountId) {
      setModalError("Please select a target account for balance settlement.");
      return;
    }

    const confirmed = window.confirm(
      `Settle remaining balance (${selectedAccount.balance ?? 0} INR via ${settlementMode}) and permanently close ${selectedAccount.accountNumber}?`
    );
    if (!confirmed) return;

    setSaving(true);
    setModalError("");

    try {
      const response = await api.post(`/accounts/${selectedAccount._id}/close-settle`, {
        settlementMode,
        targetAccountId: settlementMode === "transfer" ? targetAccountId : undefined,
        reason: actionReason.trim(),
      });

      setMessage(
        `Account settled and closed successfully.${formatNotificationNote(response.data?.notification)}`
      );
      setModal(null);
      setSelectedAccount(null);
      setActionReason("");
      await fetchAccounts();
    } catch (err) {
      setModalError(
        err.response?.data?.message || "Unable to settle and close account."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleNomineeSave = async () => {
    if (!selectedAccount) return;

    if (nomineeReason.trim().length < 5) {
      setModalError("Please provide a reason (at least 5 characters) for nominee updates.");
      return;
    }

    setSaving(true);
    setModalError("");

    try {
      const response = await api.patch(
        `/accounts/${selectedAccount._id}/nominee`,
        {
          nomineeOptOut: nomineeOptOutEdit,
          nominee: nomineeOptOutEdit ? undefined : nomineeEdit,
          reason: nomineeReason.trim(),
        }
      );

      setSelectedAccount(response.data?.data || selectedAccount);
      setShowNomineeEditor(false);
      setNomineeReason("");
      setMessage(
        `${response.data?.message || "Nominee updated successfully."}${formatNotificationNote(response.data?.notification)}`
      );
      await fetchAccounts();
    } catch (err) {
      setModalError(
        err.response?.data?.message || "Unable to update nominee details."
      );
    } finally {
      setSaving(false);
    }
  };

  const allowedNextStatuses = {
    active: ["frozen", "closed"],
    inactive: ["frozen", "closed"],
    dormant: ["frozen", "closed"],
    frozen: ["active", "closed"],
    closed: [],
    rejected: [],
  };

  const handleStatusChange = async (nextStatus) => {
    if (!selectedAccount) return;

    if (actionReason.trim().length < 5) {
      setModalError("Please provide a reason (at least 5 characters) for this status change.");
      return;
    }

    const confirmed = window.confirm(
      `Change account ${selectedAccount.accountNumber} status to ${nextStatus}?`
    );

    if (!confirmed) return;

    setSaving(true);
    setModalError("");

    try {
      const response = await api.patch(
        `/accounts/${selectedAccount._id}/status`,
        {
          status: nextStatus,
          reason: actionReason.trim(),
          ...(nextStatus === "frozen" ? { freezeType } : {}),
        }
      );

      setMessage(
        `Account status changed to ${nextStatus}.${formatNotificationNote(response.data?.notification)}`
      );
      setModal(null);
      setSelectedAccount(null);
      setActionReason("");

      await fetchAccounts();
    } catch (err) {
      setModalError(
        err.response?.data?.message ||
        "Unable to update account status."
      );
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (account) => {
    setSelectedAccount(account);
    setActionReason("");
    setFreezeType(account.freezeType || "total_freeze");
    setLienAmountInput(String(account.lienAmount ?? 0));
    setLienReasonInput("");
    setSettlementMode("cash");
    setTargetAccountId("");
    setShowNomineeEditor(false);
    setNomineeOptOutEdit(Boolean(account.nomineeOptOut));
    setNomineeEdit({
      name: account.nominee?.name || "",
      relationship: account.nominee?.relationship || "",
      dateOfBirth: account.nominee?.dateOfBirth
        ? String(account.nominee.dateOfBirth).slice(0, 10)
        : "",
      mobile: account.nominee?.mobile || "",
      address: account.nominee?.address || "",
      guardianName: account.nominee?.guardianName || "",
      guardianRelationship: account.nominee?.guardianRelationship || "",
    });
    setNomineeReason("");
    setActiveTransferTargets([]);
    setModal("view");
    setError("");
    setModalError("");
    setMessage("");
    setLoadingDetails(true);

    try {
      const detailRes = await api.get(`/accounts/${account._id}`);
      const full = detailRes.data?.data;

      if (full) {
        setSelectedAccount(full);
        setLienAmountInput(String(full.lienAmount ?? 0));
        setNomineeOptOutEdit(Boolean(full.nomineeOptOut));
        setNomineeEdit({
          name: full.nominee?.name || "",
          relationship: full.nominee?.relationship || "",
          dateOfBirth: full.nominee?.dateOfBirth
            ? String(full.nominee.dateOfBirth).slice(0, 10)
            : "",
          mobile: full.nominee?.mobile || "",
          address: full.nominee?.address || "",
          guardianName: full.nominee?.guardianName || "",
          guardianRelationship: full.nominee?.guardianRelationship || "",
        });

        if (
          canUpdate &&
          ["savings", "current"].includes(full.accountType) &&
          ["active", "inactive"].includes(full.status) &&
          (full.balancePaise || 0) > 0
        ) {
          const targetsRes = await api.get("/accounts", {
            params: { status: "active", page: 1, limit: 50 },
          });
          setActiveTransferTargets(
            (targetsRes.data?.data || []).filter(
              (a) => a._id !== full._id && ["savings", "current"].includes(a.accountType)
            )
          );
        }
      }
    } catch (err) {
      setModalError(
        err.response?.data?.message || "Unable to load full account details."
      );
    } finally {
      setLoadingDetails(false);
    }
  };

  const isMakerSameAsCurrentUser =
    selectedAccount?.createdBy &&
    user?._id &&
    String(selectedAccount.createdBy._id || selectedAccount.createdBy) ===
      String(user._id) &&
    user?.role !== "super_admin";

  const hasActiveFilters = Boolean(search || accountType || status);

  const clearFilters = () => {
    setSearch("");
    setAccountType("");
    setStatus("");
    setPage(1);
  };

  const summaryCards = [
    {
      key: "all",
      label: "Total Accounts",
      value: summary.total ?? 0,
      hint: `${summary.closed ?? 0} closed`,
      icon: Wallet,
      iconClass: "bg-blue-50 text-blue-900",
      active: !status && !accountType,
      onClick: () => {
        setStatus("");
        setAccountType("");
        setPage(1);
      },
    },
    {
      key: "pending",
      label: "Pending Approvals",
      value: summary.pending ?? 0,
      hint: "Awaiting checker activation",
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-700",
      active: status === "pending",
      onClick: () => {
        setStatus((prev) => (prev === "pending" ? "" : "pending"));
        setPage(1);
      },
    },
    {
      key: "active",
      label: "Active Accounts",
      value: summary.active ?? 0,
      hint: "Operational accounts",
      icon: CheckCircle,
      iconClass: "bg-emerald-50 text-emerald-700",
      active: status === "active",
      onClick: () => {
        setStatus((prev) => (prev === "active" ? "" : "active"));
        setPage(1);
      },
    },
    {
      key: "frozen_dormant",
      label: "Frozen / Dormant",
      value: (summary.frozen ?? 0) + (summary.dormant ?? 0) + (summary.inactive ?? 0),
      hint: `${summary.frozen ?? 0} frozen • ${(summary.dormant ?? 0) + (summary.inactive ?? 0)} dormant/inactive`,
      icon: ShieldAlert,
      iconClass: "bg-red-50 text-red-700",
      active: status === "frozen",
      onClick: () => {
        setStatus((prev) => (prev === "frozen" ? "" : "frozen"));
        setPage(1);
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Account Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage branch-scoped customer accounts, holds/liens, dormancy, and lifecycle controls.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canApprove && (
            <button
              onClick={handleDormancyScan}
              disabled={scanningDormancy}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              <Clock size={16} />
              {scanningDormancy ? "Scanning..." : "Run Dormancy Scan"}
            </button>
          )}

          {canCreate && (
            <button
              onClick={() => {
                setModal("create");
                setSelectedAccount(null);
                setError("");
                setModalError("");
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {summaryCards.map(
              ({ key, label, value, hint, icon: Icon, iconClass, active, onClick }) => (
                <button
                  key={key}
                  type="button"
                  onClick={onClick}
                  className={`text-left rounded-xl border bg-white p-5 shadow-2xs transition ${
                    active
                      ? "border-blue-900/60 ring-1 ring-blue-900/15"
                      : "border-slate-200/90 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {label}
                    </p>
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconClass}`}
                    >
                      <Icon size={17} />
                    </div>
                  </div>

                  <p className="mt-2.5 text-2xl font-bold tabular-nums text-gray-900">
                    {value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{hint}</p>
                </button>
              )
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col lg:flex-row gap-3 border-b border-slate-200/80 bg-slate-50/40 p-4">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search account number, customer name, or code..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={accountType}
            onChange={(e) => {
              setAccountType(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Account Types</option>
            <option value="savings">Savings</option>
            <option value="current">Current</option>
            <option value="fixed_deposit">Fixed Deposit</option>
            <option value="recurring_deposit">Recurring Deposit</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive (12m+)</option>
            <option value="dormant">Dormant (24m+)</option>
            <option value="frozen">Frozen</option>
            <option value="rejected">Rejected</option>
            <option value="closed">Closed</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <X size={15} />
              Clear
            </button>
          )}

          <button
            onClick={fetchAccounts}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            Loading accounts...
          </div>
        ) : (
          <AccountTable
            accounts={accounts}
            onView={openDetails}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3.5">
          <p className="text-xs sm:text-sm text-slate-500">
            Showing <span className="font-medium text-slate-700 tabular-nums">{accounts.length}</span> of{" "}
            <span className="font-medium text-slate-700 tabular-nums">{pagination.total ?? 0}</span> accounts • Page{" "}
            <span className="font-medium text-slate-700 tabular-nums">{pagination.page ?? page}</span> of{" "}
            <span className="font-medium text-slate-700 tabular-nums">{pagination.totalPages ?? 1}</span>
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
              disabled={
                loading ||
                page >= (pagination.totalPages || 1)
              }
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
        </>
      )}

      {modal && (
        <AccountModal
          maxWidth={modal === "view" ? "max-w-4xl" : "max-w-3xl"}
          title={
            modal === "create"
              ? "Open New Account"
              : "Account Details"
          }
          subtitle={
            modal === "create"
              ? "Select an approved KYC-verified customer, account type/scheme, services, and optional initial funding."
              : `${selectedAccount?.accountNumber || "Account"}${selectedAccount?.customer?.fullName ? ` • ${selectedAccount.customer.fullName}` : ""}`
          }
          onClose={() => {
            setModal(null);
            setSelectedAccount(null);
            setActionReason("");
            setModalError("");
          }}
        >
          {modal === "create" ? (
            <AccountForm
              onSubmit={handleCreate}
              onCancel={() => {
                setModal(null);
                setModalError("");
              }}
              loading={saving}
              serverError={modalError}
            />
          ) : (
            <div className="space-y-4">
              {modalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {modalError}
                </div>
              )}

              {loadingDetails && (
                <p className="text-xs text-gray-500">
                  Refreshing full account details...
                </p>
              )}

              <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs">
                <AccountDetails
                  account={selectedAccount}
                  onRefreshAccount={async (acc) => {
                    await Promise.all([
                      fetchAccounts(),
                      openDetails(acc || selectedAccount),
                    ]);
                  }}
                />
              </div>

              {!["savings", "current"].includes(selectedAccount?.accountType) && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                  Fixed Deposit and Recurring Deposit accounts are governed by
                  the Term Deposits module and cannot be modified here.
                </div>
              )}

              {["savings", "current"].includes(selectedAccount?.accountType) &&
                selectedAccount?.status === "pending" &&
                canApprove && (
                  <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Account Application Review (Maker-Checker)
                    </h3>
                    {(selectedAccount.customer?.pepFlag ||
                      selectedAccount.customer?.riskCategory === "high") && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                        <strong>High-Risk / PEP Enhanced Due Diligence:</strong>{" "}
                        {selectedAccount.eddRemarks || "EDD remarks missing."}
                      </div>
                    )}

                    {isMakerSameAsCurrentUser ? (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                        Maker-checker policy: you created this application, so
                        another authorized checker must approve or reject it.
                      </div>
                    ) : (
                      <>
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-gray-700">
                            Approval Remarks / Rejection Reason (required for rejection, min 5 chars)
                          </label>
                          <input
                            type="text"
                            value={actionReason}
                            onChange={(e) => setActionReason(e.target.value)}
                            placeholder="Enter verification note or rejection reason..."
                            maxLength={300}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={saving}
                            onClick={() => handleApproveOrReject("approve")}
                            className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
                          >
                            {saving ? "Processing..." : "Approve & Activate"}
                          </button>

                          <button
                            disabled={saving}
                            onClick={() => handleApproveOrReject("reject")}
                            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
                          >
                            {saving ? "Processing..." : "Reject Application"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

              {["savings", "current"].includes(selectedAccount?.accountType) &&
                ["inactive", "dormant"].includes(selectedAccount?.status) &&
                canApprove && (
                  <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Dormancy / Inactivity Reactivation (KYC Verified Required)
                    </h3>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-gray-700">
                        Reactivation Reason (min 5 characters) *
                      </label>
                      <input
                        type="text"
                        value={actionReason}
                        onChange={(e) => setActionReason(e.target.value)}
                        placeholder="Customer re-KYC confirmed in branch..."
                        maxLength={300}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <button
                      disabled={saving}
                      onClick={handleReactivate}
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      {saving ? "Reactivating..." : "Reactivate Account"}
                    </button>
                  </div>
                )}

              {selectedAccount &&
                selectedAccount.accountMode !== "corporate" &&
                !["closed", "rejected"].includes(selectedAccount.status) &&
                canUpdate && (
                  <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-gray-900">
                        Nominee Governance (Form DA-1 / DA-2)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowNomineeEditor((prev) => !prev)}
                        className="text-xs font-medium text-blue-700 hover:underline"
                      >
                        {showNomineeEditor ? "Hide Nominee Form" : "Edit Nominee / Opt-Out"}
                      </button>
                    </div>

                    {showNomineeEditor && (
                      <div className="rounded-xl border border-gray-200 bg-slate-50/70 p-4 space-y-3">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={nomineeOptOutEdit}
                            onChange={(e) => setNomineeOptOutEdit(e.target.checked)}
                            className="rounded border-gray-300 accent-blue-900"
                          />
                          Customer opts out of nomination
                        </label>

                        {!nomineeOptOutEdit && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={nomineeEdit.name}
                              onChange={(e) =>
                                setNomineeEdit((p) => ({ ...p, name: e.target.value }))
                              }
                              placeholder="Nominee Name *"
                              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            />
                            <select
                              value={nomineeEdit.relationship}
                              onChange={(e) =>
                                setNomineeEdit((p) => ({
                                  ...p,
                                  relationship: e.target.value,
                                }))
                              }
                              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            >
                              <option value="">Relationship *</option>
                              <option value="spouse">Spouse</option>
                              <option value="son">Son</option>
                              <option value="daughter">Daughter</option>
                              <option value="father">Father</option>
                              <option value="mother">Mother</option>
                              <option value="brother">Brother</option>
                              <option value="sister">Sister</option>
                              <option value="other">Other</option>
                            </select>
                            <input
                              type="date"
                              value={nomineeEdit.dateOfBirth}
                              onChange={(e) =>
                                setNomineeEdit((p) => ({
                                  ...p,
                                  dateOfBirth: e.target.value,
                                }))
                              }
                              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            />
                            <input
                              type="text"
                              value={nomineeEdit.mobile}
                              onChange={(e) =>
                                setNomineeEdit((p) => ({ ...p, mobile: e.target.value }))
                              }
                              placeholder="Nominee Mobile (10 digits)"
                              maxLength={10}
                              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            />
                            <input
                              type="text"
                              value={nomineeEdit.address}
                              onChange={(e) =>
                                setNomineeEdit((p) => ({ ...p, address: e.target.value }))
                              }
                              placeholder="Nominee Address"
                              className="sm:col-span-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            />
                            <input
                              type="text"
                              value={nomineeEdit.guardianName}
                              onChange={(e) =>
                                setNomineeEdit((p) => ({
                                  ...p,
                                  guardianName: e.target.value,
                                }))
                              }
                              placeholder="Guardian Name (required if nominee < 18)"
                              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            />
                            <input
                              type="text"
                              value={nomineeEdit.guardianRelationship}
                              onChange={(e) =>
                                setNomineeEdit((p) => ({
                                  ...p,
                                  guardianRelationship: e.target.value,
                                }))
                              }
                              placeholder="Guardian Relationship"
                              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            />
                          </div>
                        )}

                        <input
                          type="text"
                          value={nomineeReason}
                          onChange={(e) => setNomineeReason(e.target.value)}
                          placeholder="Reason / customer request reference (min 5 chars) *"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                        />

                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleNomineeSave}
                          className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save Nominee Update"}
                        </button>
                      </div>
                    )}
                  </div>
                )}

              {["savings", "current"].includes(selectedAccount?.accountType) &&
                ["active", "inactive", "dormant", "frozen"].includes(
                  selectedAccount?.status
                ) &&
                canUpdate && (
                  <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Lien / Earmark Hold Management
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-gray-700">
                          Lien Amount (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={lienAmountInput}
                          onChange={(e) => setLienAmountInput(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-gray-700">
                          Lien Reason (min 5 chars) *
                        </label>
                        <input
                          type="text"
                          value={lienReasonInput}
                          onChange={(e) => setLienReasonInput(e.target.value)}
                          placeholder="Loan collateral, cheque hold, legal order..."
                          maxLength={300}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={saving}
                        onClick={() => handleLienUpdate(null)}
                        className="rounded-lg border border-blue-700 px-3 py-2 text-sm font-medium text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                      >
                        {saving ? "Saving..." : "Update Lien"}
                      </button>
                      {(selectedAccount.lienAmountPaise || 0) > 0 && (
                        <button
                          disabled={saving}
                          onClick={() => handleLienUpdate(0)}
                          className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          Release Lien (₹0)
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {["savings", "current"].includes(selectedAccount?.accountType) &&
                canUpdate &&
                allowedNextStatuses[selectedAccount?.status]?.length > 0 && (
                  <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Account Lifecycle Controls
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-gray-700">
                          Mandatory Reason (min 5 characters) *
                        </label>
                        <input
                          type="text"
                          value={actionReason}
                          onChange={(e) => setActionReason(e.target.value)}
                          placeholder="Reason for freeze, unfreeze, or closure..."
                          maxLength={300}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>

                      {["active", "inactive", "dormant"].includes(
                        selectedAccount.status
                      ) && (
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-gray-700">
                            Freeze Type (when freezing)
                          </label>
                          <select
                            value={freezeType}
                            onChange={(e) => setFreezeType(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                          >
                            <option value="total_freeze">Total Freeze (No Debits or Credits)</option>
                            <option value="debit_freeze">Debit Freeze (Post No Debits)</option>
                            <option value="credit_freeze">Credit Freeze (Post No Credits)</option>
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {allowedNextStatuses[selectedAccount.status].map(
                        (nextStatus) => (
                          <button
                            key={nextStatus}
                            disabled={saving}
                            onClick={() => handleStatusChange(nextStatus)}
                            className={`rounded-lg border px-3 py-2 text-sm capitalize disabled:opacity-50 ${
                              nextStatus === "closed"
                                ? "border-red-300 text-red-700 hover:bg-red-50"
                                : "border-gray-300 hover:bg-gray-50"
                            }`}
                          >
                            {saving
                              ? "Updating..."
                              : nextStatus === "active"
                                ? "Unfreeze (Activate)"
                                : nextStatus === "frozen"
                                  ? "Freeze Account"
                                  : "Close Account (₹0 Balance)"}
                          </button>
                        )
                      )}
                    </div>

                    {(selectedAccount.balancePaise || 0) > 0 &&
                      ["active", "inactive"].includes(selectedAccount.status) && (
                        <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-3.5 space-y-3">
                          <p className="text-xs font-semibold text-red-900">
                            Settle Remaining Balance & Close Account (Bypasses Min Balance)
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-xs text-gray-700">
                                Payout Method
                              </label>
                              <select
                                value={settlementMode}
                                onChange={(e) => setSettlementMode(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                              >
                                <option value="cash">Cash Payout</option>
                                <option value="transfer">Transfer to Active Account</option>
                              </select>
                            </div>

                            {settlementMode === "transfer" && (
                              <div>
                                <label className="mb-1 block text-xs text-gray-700">
                                  Destination Account
                                </label>
                                <select
                                  value={targetAccountId}
                                  onChange={(e) => setTargetAccountId(e.target.value)}
                                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                                >
                                  <option value="">Select destination account</option>
                                  {activeTransferTargets.map((acc) => (
                                    <option key={acc._id} value={acc._id}>
                                      {acc.accountNumber} — {acc.customer?.fullName || "Customer"}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                          <button
                            disabled={saving}
                            onClick={handleCloseAndSettle}
                            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
                          >
                            {saving ? "Settling..." : "Settle Balance & Close Account"}
                          </button>
                        </div>
                      )}
                  </div>
                )}
            </div>
          )}
        </AccountModal>
      )}
    </div>
  );
}
