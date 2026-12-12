import { useCallback, useEffect, useState } from "react";
import { Plus, Power, Sparkles } from "lucide-react";
import api from "../../lib/api";
import usePermission from "../../hooks/usePermission";
import { formatINR } from "../../utils/formatters";

const categoryLabels = {
  regular: "Regular Savings",
  zero_balance: "Zero-Balance / BSBDA",
  minor: "Minor / Student",
  senior_citizen: "Senior Citizen",
  premium: "Privilege / High-Value",
  current: "Current / Business",
};

const initialForm = {
  productCode: "",
  productName: "",
  accountType: "savings",
  schemeCategory: "regular",
  description: "",
  minimumBalance: "1000",
  interestRate: "4.0",
  agentCommissionPercent: "0",
  dailyWithdrawalLimit: "200000",
  dailyTransferLimit: "500000",
  portalEligible: true,
  allowJoint: true,
  allowMinor: false,
  minCustomerAge: "18",
  maxCustomerAge: "",
};

export default function SavingsProductManager() {
  const { can } = usePermission();
  const canManage = can("accounts.products.manage");

  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/accounts/products");
      setProducts(data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load savings schemes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get("/accounts/products");
        if (!cancelled) {
          setError("");
          setProducts(data.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load savings schemes"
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
      const { data } = await api.post("/accounts/products/seed");
      setMessage(data.message);
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to seed default schemes");
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setMessage("");
      await api.post("/accounts/products", {
        ...form,
        maxCustomerAge: form.maxCustomerAge === "" ? null : Number(form.maxCustomerAge),
      });
      setForm(initialForm);
      setShowAdd(false);
      setMessage("Savings product scheme created successfully.");
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create savings scheme");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (product) => {
    const next = product.status === "active" ? "inactive" : "active";
    try {
      setError("");
      await api.patch(`/accounts/products/${product._id}/status`, { status: next });
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update scheme status");
    }
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-700";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Account Product / Scheme Tiers
          </h2>
          <p className="text-xs text-gray-500">
            Configure Savings & Current account tiers: minimum balance, interest rate, daily debit limits, age eligibility, and portal access.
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

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</div>
      )}

      {showAdd && canManage && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border bg-white p-5 space-y-4"
        >
          <h3 className="font-semibold text-gray-900 text-sm">
            Create New Account Scheme
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Account Type *
              </label>
              <select
                value={form.accountType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setForm((p) => ({
                    ...p,
                    accountType: nextType,
                    schemeCategory: nextType === "current" ? "current" : "regular",
                    interestRate: nextType === "current" ? "0" : p.interestRate,
                    allowMinor: nextType === "current" ? false : p.allowMinor,
                  }));
                }}
                className={inputClass}
              >
                <option value="savings">Savings</option>
                <option value="current">Current</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Scheme Code *
              </label>
              <input
                required
                value={form.productCode}
                onChange={(e) => setForm((p) => ({ ...p, productCode: e.target.value }))}
                placeholder="e.g. SB-CORP"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Scheme Name *
              </label>
              <input
                required
                value={form.productName}
                onChange={(e) => setForm((p) => ({ ...p, productName: e.target.value }))}
                placeholder="e.g. Salary / Corporate Savings"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Category *
              </label>
              <select
                value={form.schemeCategory}
                onChange={(e) => setForm((p) => ({ ...p, schemeCategory: e.target.value }))}
                className={inputClass}
              >
                <option value="regular">Regular</option>
                <option value="zero_balance">Zero-Balance / BSBDA</option>
                <option value="minor">Minor</option>
                <option value="senior_citizen">Senior Citizen</option>
                <option value="premium">Premium / Privilege</option>
                <option value="current">Current / Business</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Interest Rate (% p.a.) *
              </label>
              <input
                required
                type="number"
                step="0.05"
                min="0"
                max="20"
                value={form.interestRate}
                onChange={(e) => setForm((p) => ({ ...p, interestRate: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Agent Commission (%)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="25"
                value={form.agentCommissionPercent}
                onChange={(e) =>
                  setForm((p) => ({ ...p, agentCommissionPercent: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Minimum Balance (₹) *
              </label>
              <input
                required
                type="number"
                step="1"
                min="0"
                value={form.minimumBalance}
                onChange={(e) => setForm((p) => ({ ...p, minimumBalance: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Daily Withdrawal Limit (₹) *
              </label>
              <input
                required
                type="number"
                step="1"
                min="0"
                value={form.dailyWithdrawalLimit}
                onChange={(e) =>
                  setForm((p) => ({ ...p, dailyWithdrawalLimit: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Daily Transfer Limit (₹) *
              </label>
              <input
                required
                type="number"
                step="1"
                min="0"
                value={form.dailyTransferLimit}
                onChange={(e) =>
                  setForm((p) => ({ ...p, dailyTransferLimit: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Min Age
                </label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  value={form.minCustomerAge}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, minCustomerAge: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Max Age
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  placeholder="None"
                  value={form.maxCustomerAge}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maxCustomerAge: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <input
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Scheme description..."
            className={inputClass}
          />

          <div className="flex flex-wrap gap-5 text-xs font-medium text-gray-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.portalEligible}
                onChange={(e) =>
                  setForm((p) => ({ ...p, portalEligible: e.target.checked }))
                }
              />
              Online Portal Eligible
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowJoint}
                onChange={(e) =>
                  setForm((p) => ({ ...p, allowJoint: e.target.checked }))
                }
              />
              Allow Joint Accounts
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowMinor}
                onChange={(e) =>
                  setForm((p) => ({ ...p, allowMinor: e.target.checked }))
                }
              />
              Allow Minor Accounts
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Scheme"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading savings schemes...
          </div>
        ) : products.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No savings schemes configured yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3">Scheme</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Interest</th>
                  <th className="px-4 py-3">Commission</th>
                  <th className="px-4 py-3">Min Balance</th>
                  <th className="px-4 py-3">Daily Limits (WD / TRF)</th>
                  <th className="px-4 py-3">Rules</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-4 py-3">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-gray-900">
                        {prod.productName}
                      </p>
                      <p className="text-xs text-gray-500">
                        <span className="uppercase font-medium text-blue-700">
                          {prod.accountType || "savings"}
                        </span>{" "}
                        • {prod.productCode}
                        {prod.isDefault ? " • Default" : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {categoryLabels[prod.schemeCategory] || prod.schemeCategory}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-blue-900">
                      {Number(prod.interestRate).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-gray-700">
                      {Number(prod.agentCommissionPercent || 0).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 font-medium">
                      {formatINR(prod.minimumBalance)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-700">
                      <p>WD: {formatINR(prod.dailyWithdrawalLimit)}</p>
                      <p>TRF: {formatINR(prod.dailyTransferLimit)}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs space-y-0.5">
                      <p className={prod.portalEligible ? "text-green-700" : "text-red-700"}>
                        Portal: {prod.portalEligible ? "Enabled" : "Disabled"}
                      </p>
                      <p className="text-gray-500">
                        Age: {prod.minCustomerAge}
                        {prod.maxCustomerAge !== null ? `–${prod.maxCustomerAge}` : "+"}
                        {prod.allowJoint ? " • Joint" : ""}
                        {prod.allowMinor ? " • Minor" : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs capitalize ${
                          prod.status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {prod.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => toggleStatus(prod)}
                          title={
                            prod.status === "active"
                              ? "Deactivate scheme"
                              : "Activate scheme"
                          }
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs hover:bg-gray-100"
                        >
                          <Power size={14} />
                          {prod.status === "active" ? "Disable" : "Enable"}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
