import { useCallback, useEffect, useState } from "react";
import { RefreshCw, RotateCcw, Save } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import PageHeader from "../components/common/PageHeader";

const MONTHS = [
  [1, "January"],
  [2, "February"],
  [3, "March"],
  [4, "April"],
  [5, "May"],
  [6, "June"],
  [7, "July"],
  [8, "August"],
  [9, "September"],
  [10, "October"],
  [11, "November"],
  [12, "December"],
];

export default function Settings() {
  const { setUser } = useAuth();
  const { can } = usePermission();
  const toast = useToast();
  const canUpdate = can("settings.update");

  const [form, setForm] = useState(null);
  const [meta, setMeta] = useState({ updatedAt: null, updatedBy: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const applyResponse = useCallback((data) => {
    setForm({
      institution: {
        bankName: data.institution?.bankName || "",
        shortName: data.institution?.shortName || "",
        registrationNumber: data.institution?.registrationNumber || "",
        defaultIfscPrefix: data.institution?.defaultIfscPrefix || "NIDH",
        defaultCurrency: data.institution?.defaultCurrency || "INR",
        supportEmail: data.institution?.supportEmail || "",
        supportPhone: data.institution?.supportPhone || "",
        financialYearStartMonth:
          data.institution?.financialYearStartMonth || 4,
      },
      limits: {
        dailyWithdrawalLimit: String(data.limits?.dailyWithdrawalLimit ?? 200000),
        maxSingleWithdrawal: String(data.limits?.maxSingleWithdrawal ?? 200000),
        dailyTransferLimit: String(data.limits?.dailyTransferLimit ?? 500000),
        maxSingleTransfer: String(data.limits?.maxSingleTransfer ?? 500000),
        minimumSavingsBalance: String(
          data.limits?.minimumSavingsBalance ?? 1000
        ),
        makerCheckerMandatory: Boolean(data.limits?.makerCheckerMandatory),
      },
      compliance: {
        sessionTimeoutMinutes: String(
          data.compliance?.sessionTimeoutMinutes ?? 60
        ),
        maintenanceMode: Boolean(data.compliance?.maintenanceMode),
      },
    });
    setMeta({
      updatedAt: data.updatedAt || null,
      updatedBy: data.updatedBy || null,
    });
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/settings");
      applyResponse(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load system settings");
    } finally {
      setLoading(false);
    }
  }, [applyResponse]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get("/settings");
        if (!cancelled) {
          setError("");
          applyResponse(data.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load system settings"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyResponse]);

  const updateSection = (section, field, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canUpdate || !form) return;
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.put("/settings", form);
      applyResponse(data.data);
      const nextTimeout = Number(data?.data?.compliance?.sessionTimeoutMinutes);
      if (Number.isFinite(nextTimeout) && nextTimeout > 0) {
        setUser((prev) =>
          prev ? { ...prev, sessionTimeoutMinutes: nextTimeout } : prev
        );
      }
      const msg = data.message || "Settings saved successfully";
      setMessage(msg);
      toast.success(msg);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save system settings");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!canUpdate) return;
    try {
      setSaving(true);
      setError("");
      setMessage("");
      const { data } = await api.post("/settings/reset");
      applyResponse(data.data);
      const msg = data.message || "Settings restored to defaults";
      setMessage(msg);
      toast.success(msg);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to reset system settings"
      );
    } finally {
      setSaving(false);
      setConfirmResetOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="System Settings & Bank Configuration"
        subtitle="Configure institution identity, enforced transaction limits, and security controls."
        actions={
          <>
            <button
              type="button"
              onClick={fetchSettings}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            {canUpdate && (
              <button
                type="button"
                disabled={saving || loading}
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw size={14} />
                Restore Defaults
              </button>
            )}
          </>
        }
      />

      {meta.updatedAt && (
        <div className="rounded-xl border bg-blue-50/60 px-4 py-2.5 text-xs text-blue-900">
          Last updated on{" "}
          <strong>{new Date(meta.updatedAt).toLocaleString("en-IN")}</strong>
          {meta.updatedBy?.name
            ? ` by ${meta.updatedBy.name} (${meta.updatedBy.employeeId || meta.updatedBy.email})`
            : ""}
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {loading || !form ? (
        <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">
          Loading configuration...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* 1. INSTITUTION PROFILE */}
          <div className="rounded-xl border bg-white p-5 space-y-4">
            <h2 className="text-base font-semibold text-gray-900 border-b pb-2">
              Institution Profile
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Bank Legal Name
                </label>
                <input
                  value={form.institution.bankName}
                  onChange={(e) =>
                    updateSection("institution", "bankName", e.target.value)
                  }
                  disabled={!canUpdate}
                  required
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Short Display Name
                </label>
                <input
                  value={form.institution.shortName}
                  onChange={(e) =>
                    updateSection("institution", "shortName", e.target.value)
                  }
                  disabled={!canUpdate}
                  required
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  CIN / Registration Number
                </label>
                <input
                  value={form.institution.registrationNumber}
                  onChange={(e) =>
                    updateSection(
                      "institution",
                      "registrationNumber",
                      e.target.value
                    )
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Default IFSC Prefix
                  </label>
                  <input
                    value={form.institution.defaultIfscPrefix}
                    onChange={(e) =>
                      updateSection(
                        "institution",
                        "defaultIfscPrefix",
                        e.target.value.toUpperCase()
                      )
                    }
                    maxLength={4}
                    disabled={!canUpdate}
                    className="w-full rounded-lg border px-3 py-2 text-sm uppercase disabled:bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Base Currency
                  </label>
                  <input
                    value={form.institution.defaultCurrency}
                    disabled
                    className="w-full rounded-lg border bg-gray-100 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  value={form.institution.supportEmail}
                  onChange={(e) =>
                    updateSection("institution", "supportEmail", e.target.value)
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Support Phone
                </label>
                <input
                  value={form.institution.supportPhone}
                  onChange={(e) =>
                    updateSection("institution", "supportPhone", e.target.value)
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Financial Year Start Month
                </label>
                <select
                  value={form.institution.financialYearStartMonth}
                  onChange={(e) =>
                    updateSection(
                      "institution",
                      "financialYearStartMonth",
                      Number(e.target.value)
                    )
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                >
                  {MONTHS.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. TRANSACTION LIMITS */}
          <div className="rounded-xl border bg-white p-5 space-y-4">
            <h2 className="text-base font-semibold text-gray-900 border-b pb-2">
              Transaction & Cashflow Limits (INR)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Daily Withdrawal Limit (INR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.limits.dailyWithdrawalLimit}
                  onChange={(e) =>
                    updateSection(
                      "limits",
                      "dailyWithdrawalLimit",
                      e.target.value
                    )
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Max Single Withdrawal (INR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.limits.maxSingleWithdrawal}
                  onChange={(e) =>
                    updateSection("limits", "maxSingleWithdrawal", e.target.value)
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Daily Transfer Limit (INR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.limits.dailyTransferLimit}
                  onChange={(e) =>
                    updateSection("limits", "dailyTransferLimit", e.target.value)
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Max Single Transfer (INR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.limits.maxSingleTransfer}
                  onChange={(e) =>
                    updateSection("limits", "maxSingleTransfer", e.target.value)
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Minimum Savings Balance (INR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.limits.minimumSavingsBalance}
                  onChange={(e) =>
                    updateSection(
                      "limits",
                      "minimumSavingsBalance",
                      e.target.value
                    )
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div className="flex items-center pt-5">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.limits.makerCheckerMandatory}
                    onChange={(e) =>
                      updateSection(
                        "limits",
                        "makerCheckerMandatory",
                        e.target.checked
                      )
                    }
                    disabled={!canUpdate}
                    className="rounded border-gray-300"
                  />
                  Enforce Maker-Checker Dual Control
                </label>
              </div>
            </div>
          </div>

          {/* 3. SECURITY & COMPLIANCE */}
          <div className="rounded-xl border bg-white p-5 space-y-4">
            <h2 className="text-base font-semibold text-gray-900 border-b pb-2">
              Security & Compliance Controls
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Session Timeout (Minutes)
                </label>
                <input
                  type="number"
                  min="5"
                  max="1440"
                  value={form.compliance.sessionTimeoutMinutes}
                  onChange={(e) =>
                    updateSection(
                      "compliance",
                      "sessionTimeoutMinutes",
                      e.target.value
                    )
                  }
                  disabled={!canUpdate}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                />
              </div>

              <div className="pt-4 md:pt-5">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.compliance.maintenanceMode}
                    onChange={(e) =>
                      updateSection(
                        "compliance",
                        "maintenanceMode",
                        e.target.checked
                      )
                    }
                    disabled={!canUpdate}
                    className="rounded border-gray-300"
                  />
                  Maintenance Mode Flag (blocks non-Super Admin access)
                </label>
              </div>
            </div>
          </div>

          {canUpdate && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-md bg-blue-900 px-5 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Save size={15} />
                {saving ? "Saving..." : "Save System Settings"}
              </button>
            </div>
          )}
        </form>
      )}

      <ConfirmDialog
        open={confirmResetOpen}
        title="Restore Default System Settings"
        message="This will revert institution configuration, transaction thresholds, and compliance parameters back to bank defaults."
        tone="warning"
        confirmLabel="Restore Defaults"
        loading={saving}
        onConfirm={handleReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
