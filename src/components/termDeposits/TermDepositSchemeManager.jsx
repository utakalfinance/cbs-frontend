import { useCallback, useEffect, useState } from "react";
import { Plus, Power, Sparkles, Check } from "lucide-react";
import api from "../../lib/api";
import usePermission from "../../hooks/usePermission";

const initialForm = {
  productCode: "",
  productName: "",
  depositType: "fd",
  tenureMonths: "12",
  interestRate: "7.0",
  agentCommissionPercent: "3.0",
};

export default function TermDepositSchemeManager() {
  const { can } = usePermission();
  const canManage = can("term_deposits.manage");

  const [schemes, setSchemes] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ interestRate: "", agentCommissionPercent: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchSchemes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/term-deposits/products");
      setSchemes(data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load FD/RD schemes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get("/term-deposits/products");
        if (!cancelled) {
          setError("");
          setSchemes(data.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load FD/RD schemes"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSeed = async () => {
    try {
      setError("");
      setMessage("");
      const { data } = await api.post("/term-deposits/products/seed");
      setMessage(data.message);
      fetchSchemes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to seed FD/RD schemes");
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setMessage("");
      await api.post("/term-deposits/products", form);
      setForm(initialForm);
      setShowAdd(false);
      setMessage("Term deposit scheme created successfully.");
      fetchSchemes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create scheme");
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async (schemeId) => {
    try {
      setError("");
      setMessage("");
      await api.patch(`/term-deposits/products/${schemeId}`, {
        interestRate: Number(editDraft.interestRate),
        agentCommissionPercent: Number(editDraft.agentCommissionPercent),
      });
      setEditingId(null);
      setMessage("Scheme rate and commission updated.");
      fetchSchemes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update scheme");
    }
  };

  const toggleStatus = async (scheme) => {
    const next = scheme.status === "active" ? "inactive" : "active";
    try {
      setError("");
      await api.patch(`/term-deposits/products/${scheme._id}/status`, { status: next });
      fetchSchemes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            FD & RD Rate & Commission Schemes
          </h2>
          <p className="text-xs text-gray-500">
            Configure standard FD/RD tenure slabs, interest rates, and agent commission percentages used in teller forms and margin reports.
          </p>
        </div>

        {canManage && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSeed}
              className="flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-sm hover:bg-gray-50"
            >
              <Sparkles size={15} />
              Seed Default Schemes
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((p) => !p)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus size={16} />
              {showAdd ? "Close Form" : "Add Scheme"}
            </button>
          </div>
        )}
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</div>}

      {showAdd && canManage && (
        <form onSubmit={handleCreate} className="rounded-xl border bg-white p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Code *</label>
              <input
                required
                placeholder="e.g. FD-2"
                value={form.productCode}
                onChange={(e) => setForm((p) => ({ ...p, productCode: e.target.value }))}
                className="w-full rounded-lg border p-2 text-sm uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-gray-700">Scheme Name *</label>
              <input
                required
                placeholder="e.g. Fixed Deposit 2 Years"
                value={form.productName}
                onChange={(e) => setForm((p) => ({ ...p, productName: e.target.value }))}
                className="w-full rounded-lg border p-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Type *</label>
              <select
                value={form.depositType}
                onChange={(e) => setForm((p) => ({ ...p, depositType: e.target.value }))}
                className="w-full rounded-lg border p-2 text-sm"
              >
                <option value="fd">Fixed Deposit (FD)</option>
                <option value="rd">Recurring Deposit (RD)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Tenure (Months) *</label>
              <input
                required
                type="number"
                min="1"
                max="120"
                value={form.tenureMonths}
                onChange={(e) => setForm((p) => ({ ...p, tenureMonths: e.target.value }))}
                className="w-full rounded-lg border p-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Rate % *</label>
                <input
                  required
                  type="number"
                  step="0.1"
                  min="0"
                  max="30"
                  value={form.interestRate}
                  onChange={(e) => setForm((p) => ({ ...p, interestRate: e.target.value }))}
                  className="w-full rounded-lg border p-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Comm %</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="25"
                  value={form.agentCommissionPercent}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, agentCommissionPercent: e.target.value }))
                  }
                  className="w-full rounded-lg border p-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border px-3 py-1.5 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-900 px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Scheme"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading FD & RD schemes...</div>
        ) : schemes.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">No schemes configured yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Scheme Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Tenure</th>
                  <th className="px-4 py-3">Interest %</th>
                  <th className="px-4 py-3">Commission %</th>
                  <th className="px-4 py-3">Total Cost / ₹100</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-4 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {schemes.map((s) => {
                  const isEditing = editingId === s._id;
                  const totalCost =
                    Number(isEditing ? editDraft.interestRate : s.interestRate) +
                    Number(isEditing ? editDraft.agentCommissionPercent : s.agentCommissionPercent || 0);

                  return (
                    <tr key={s._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono font-semibold text-blue-900">
                        {s.productCode}
                      </td>
                      <td className="px-4 py-3 font-medium">{s.productName}</td>
                      <td className="px-4 py-3 uppercase text-xs font-semibold">{s.depositType}</td>
                      <td className="px-4 py-3 text-xs">{s.tenureMonths} months</td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="30"
                            value={editDraft.interestRate}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, interestRate: e.target.value }))
                            }
                            className="w-20 rounded border px-2 py-1 text-xs"
                          />
                        ) : (
                          <span className="font-semibold text-blue-900">
                            {Number(s.interestRate).toFixed(2)}%
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="25"
                            value={editDraft.agentCommissionPercent}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                agentCommissionPercent: e.target.value,
                              }))
                            }
                            className="w-20 rounded border px-2 py-1 text-xs"
                          />
                        ) : (
                          <span>{Number(s.agentCommissionPercent || 0).toFixed(2)}%</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-amber-800">
                        ₹{totalCost.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                            s.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => saveEdit(s._id)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-900 px-2.5 py-1 text-xs text-white"
                                >
                                  <Check size={12} />
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="rounded-lg border px-2 py-1 text-xs"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(s._id);
                                    setEditDraft({
                                      interestRate: String(s.interestRate),
                                      agentCommissionPercent: String(s.agentCommissionPercent || 0),
                                    });
                                  }}
                                  className="rounded-lg border px-2.5 py-1 text-xs hover:bg-gray-50"
                                >
                                  Edit Rates
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleStatus(s)}
                                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs hover:bg-gray-50"
                                >
                                  <Power size={12} />
                                  {s.status === "active" ? "Disable" : "Enable"}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
