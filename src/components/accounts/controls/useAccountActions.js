import { useState } from "react";
import api from "../../../lib/api";
import {
  EMPTY_NOMINEE_EDIT,
  buildInitialNomineeEdit,
  formatNotificationNote,
} from "./accountsPageUtils";

export function useAccountActions({
  canUpdate,
  fetchAccounts,
  setPage,
  setError,
  setMessage,
}) {
  const [saving, setSaving] = useState(false);
  const [scanningDormancy, setScanningDormancy] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [modalError, setModalError] = useState("");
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
  const [nomineeEdit, setNomineeEdit] = useState(EMPTY_NOMINEE_EDIT);
  const [nomineeReason, setNomineeReason] = useState("");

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
      setModalError(err.response?.data?.message || "Unable to create account.");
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
      setError(err.response?.data?.message || "Unable to run dormancy scan.");
    } finally {
      setScanningDormancy(false);
    }
  };

  const handleApproveOrReject = async (decision) => {
    if (!selectedAccount) return;

    if (decision === "reject" && actionReason.trim().length < 5) {
      setModalError(
        "Please enter a rejection reason (at least 5 characters)."
      );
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
        err.response?.data?.message || `Unable to ${decision} account.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReactivate = async () => {
    if (!selectedAccount) return;

    if (actionReason.trim().length < 5) {
      setModalError(
        "Please provide a reactivation reason (at least 5 characters)."
      );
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

    const amountToUse =
      overrideAmount !== null ? overrideAmount : lienAmountInput;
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
      setLienAmountInput(
        String(response.data?.data?.lienAmount ?? amountToUse)
      );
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
      const response = await api.post(
        `/accounts/${selectedAccount._id}/close-settle`,
        {
          settlementMode,
          targetAccountId:
            settlementMode === "transfer" ? targetAccountId : undefined,
          reason: actionReason.trim(),
        }
      );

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
      setModalError(
        "Please provide a reason (at least 5 characters) for nominee updates."
      );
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

  const handleStatusChange = async (nextStatus) => {
    if (!selectedAccount) return;

    if (actionReason.trim().length < 5) {
      setModalError(
        "Please provide a reason (at least 5 characters) for this status change."
      );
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
        err.response?.data?.message || "Unable to update account status."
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
    setNomineeEdit(buildInitialNomineeEdit(account));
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
        setNomineeEdit(buildInitialNomineeEdit(full));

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
              (a) =>
                a._id !== full._id &&
                ["savings", "current"].includes(a.accountType)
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

  return {
    saving,
    scanningDormancy,
    loadingDetails,
    modalError,
    setModalError,
    modal,
    setModal,
    selectedAccount,
    setSelectedAccount,
    actionReason,
    setActionReason,
    freezeType,
    setFreezeType,
    lienAmountInput,
    setLienAmountInput,
    lienReasonInput,
    setLienReasonInput,
    settlementMode,
    setSettlementMode,
    targetAccountId,
    setTargetAccountId,
    activeTransferTargets,
    showNomineeEditor,
    setShowNomineeEditor,
    nomineeOptOutEdit,
    setNomineeOptOutEdit,
    nomineeEdit,
    setNomineeEdit,
    nomineeReason,
    setNomineeReason,
    handleCreate,
    handleDormancyScan,
    handleApproveOrReject,
    handleReactivate,
    handleLienUpdate,
    handleCloseAndSettle,
    handleNomineeSave,
    handleStatusChange,
    openDetails,
  };
}
