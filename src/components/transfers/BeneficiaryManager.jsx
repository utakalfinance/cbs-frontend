import { useCallback, useEffect, useState } from "react";
import { Plus, Power, Search } from "lucide-react";
import api from "../../lib/api";
import usePermission from "../../hooks/usePermission";

const initialForm = {
  customerId: "",
  beneficiaryName: "",
  nickname: "",
  transferChannel: "internal",
  internalAccountId: "",
  accountNumber: "",
  confirmAccountNumber: "",
  ifscCode: "",
  bankName: "",
  upiId: "",
};

const INITIAL_FILTERS = {
  search: "",
  transferChannel: "",
  status: "",
};

export default function BeneficiaryManager() {
  const { can } = usePermission();
  const canManage = can("beneficiaries.manage");

  const [beneficiaries, setBeneficiaries] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [customerQuery, setCustomerQuery] = useState("");
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [accountQuery, setAccountQuery] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [selectedInternalAcc, setSelectedInternalAcc] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [renderNow] = useState(() => Date.now());

  const fetchBeneficiaries = useCallback(
    async (activeFilters = filters) => {
      await Promise.resolve();
      setLoading(true);
      setError("");
      try {
        const params = { limit: 50 };
        for (const [k, v] of Object.entries(activeFilters)) {
          if (v) params[k] = v;
        }
        const benRes = await api.get("/beneficiaries", { params });
        setBeneficiaries(benRes.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load beneficiaries");
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const params = { limit: 50 };
        for (const [k, v] of Object.entries(filters)) {
          if (v) params[k] = v;
        }
        const benRes = await api.get("/beneficiaries", { params });
        if (!cancelled) {
          setError("");
          setBeneficiaries(benRes.data.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load beneficiaries"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filters]);

  // Search active customers when Add form is open
  useEffect(() => {
    if (!showAdd) return undefined;
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get("/customers", {
          params: {
            status: "active",
            search: customerQuery.trim() || undefined,
            limit: 20,
          },
        });
        if (!ignore) {
          setCustomers(res.data.data || []);
        }
      } catch {
        // non-blocking
      }
    }, 200);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [showAdd, customerQuery]);

  // Search active internal destination accounts (excluding owner customer's own accounts)
  useEffect(() => {
    if (!showAdd || form.transferChannel !== "internal") return undefined;
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get("/accounts", {
          params: {
            status: "active",
            search: accountQuery.trim() || undefined,
            limit: 20,
          },
        });
        if (!ignore) {
          const rows = (res.data.data || []).filter((acc) => {
            const accCustId = acc.customer?._id || acc.customer;
            return !form.customerId || String(accCustId) !== String(form.customerId);
          });
          setAccounts(rows);
        }
      } catch {
        // non-blocking
      }
    }, 200);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [showAdd, form.transferChannel, form.customerId, accountQuery]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.customerId) {
      setError("Please select an owner customer.");
      return;
    }

    if (
      form.transferChannel !== "internal" &&
      form.transferChannel !== "upi" &&
      form.accountNumber.trim() !== form.confirmAccountNumber.trim()
    ) {
      setError("Account Number and Confirm Account Number do not match.");
      return;
    }

    try {
      setSaving(true);
      await api.post("/beneficiaries", form);
      setForm(initialForm);
      setSelectedCustomer(null);
      setSelectedInternalAcc(null);
      setShowAdd(false);
      await fetchBeneficiaries(filters);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add beneficiary");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (ben) => {
    const nextStatus = ben.status === "active" ? "inactive" : "active";
    try {
      await api.patch(`/beneficiaries/${ben._id}/status`, {
        status: nextStatus,
      });
      await fetchBeneficiaries(filters);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update beneficiary");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Beneficiaries Directory
          </h2>
          <p className="text-xs text-gray-500">
            Branch-scoped payee directory across Internal, NEFT, RTGS, IMPS, and UPI channels.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowAdd((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Plus size={16} />
            {showAdd ? "Close Form" : "Add Beneficiary"}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showAdd && canManage && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-gray-200 bg-white p-4 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Searchable Owner Customer */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700">
                Owner Customer *
              </label>
              {selectedCustomer ? (
                <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-xs">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {selectedCustomer.fullName}
                    </p>
                    <p className="text-gray-500 font-mono">
                      {selectedCustomer.customerCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomer(null);
                      setSelectedInternalAcc(null);
                      setForm((p) => ({ ...p, customerId: "", internalAccountId: "" }));
                    }}
                    className="text-blue-800 hover:underline font-medium"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={customerQuery}
                    onChange={(e) => setCustomerQuery(e.target.value)}
                    placeholder="Search owner customer name / CIF..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                  />
                  <div className="max-h-28 overflow-y-auto rounded-lg border border-gray-200 divide-y text-xs">
                    {customers.length === 0 ? (
                      <p className="p-2 text-gray-500">No customers found</p>
                    ) : (
                      customers.map((c) => (
                        <button
                          key={c._id}
                          type="button"
                          onClick={() => {
                            setSelectedCustomer(c);
                            setSelectedInternalAcc(null);
                            setForm((p) => ({
                              ...p,
                              customerId: c._id,
                              internalAccountId: "",
                            }));
                          }}
                          className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50"
                        >
                          <span className="font-medium text-gray-900">{c.fullName}</span>{" "}
                          <span className="font-mono text-gray-500">({c.customerCode})</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Beneficiary Name *
              </label>
              <input
                type="text"
                name="beneficiaryName"
                value={form.beneficiaryName}
                onChange={handleChange}
                required
                placeholder="Full legal / payee name"
                className="w-full rounded-lg border border-gray-300 p-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Payment Channel *
              </label>
              <select
                name="transferChannel"
                value={form.transferChannel}
                onChange={(e) => {
                  setSelectedInternalAcc(null);
                  setForm((p) => ({
                    ...p,
                    transferChannel: e.target.value,
                    internalAccountId: "",
                  }));
                }}
                className="w-full rounded-lg border border-gray-300 p-2 text-sm"
              >
                <option value="internal">Internal Bank Account</option>
                <option value="neft">NEFT</option>
                <option value="rtgs">RTGS</option>
                <option value="imps">IMPS</option>
                <option value="upi">UPI</option>
              </select>
            </div>
          </div>

          {form.transferChannel === "internal" ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700">
                Internal Destination Account (Other Customer&apos;s Active Account) *
              </label>
              {selectedInternalAcc ? (
                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-xs">
                  <span>
                    <strong className="font-mono">{selectedInternalAcc.accountNumber}</strong> —{" "}
                    {selectedInternalAcc.customer?.fullName || "Customer"} (Branch{" "}
                    {selectedInternalAcc.branch?.branchCode || "—"})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInternalAcc(null);
                      setForm((p) => ({ ...p, internalAccountId: "" }));
                    }}
                    className="text-emerald-800 hover:underline font-medium"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={accountQuery}
                    onChange={(e) => setAccountQuery(e.target.value)}
                    placeholder="Search payee account number (KNB...) or holder name..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                  />
                  <div className="max-h-28 overflow-y-auto rounded-lg border border-gray-200 divide-y text-xs">
                    {accounts.length === 0 ? (
                      <p className="p-2 text-gray-500">
                        No other-customer active accounts found.
                      </p>
                    ) : (
                      accounts.map((acc) => (
                        <button
                          key={acc._id}
                          type="button"
                          onClick={() => {
                            setSelectedInternalAcc(acc);
                            setForm((p) => ({
                              ...p,
                              internalAccountId: acc._id,
                              beneficiaryName:
                                p.beneficiaryName || acc.customer?.fullName || "",
                            }));
                          }}
                          className="w-full flex justify-between px-2.5 py-1.5 text-left hover:bg-emerald-50"
                        >
                          <span>
                            <span className="font-mono font-semibold">
                              {acc.accountNumber}
                            </span>{" "}
                            — {acc.customer?.fullName || "Customer"}
                          </span>
                          <span className="font-mono text-gray-500">
                            {acc.branch?.branchCode || "—"}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : form.transferChannel === "upi" ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                UPI ID (VPA) *
              </label>
              <input
                type="text"
                name="upiId"
                value={form.upiId}
                onChange={handleChange}
                required
                placeholder="name@bank"
                className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Account Number *
                </label>
                <input
                  type="text"
                  name="accountNumber"
                  value={form.accountNumber}
                  onChange={handleChange}
                  required
                  placeholder="Account #"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Confirm Account Number *
                </label>
                <input
                  type="text"
                  name="confirmAccountNumber"
                  value={form.confirmAccountNumber}
                  onChange={handleChange}
                  required
                  placeholder="Re-enter account #"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  IFSC Code (11 chars) *
                </label>
                <input
                  type="text"
                  name="ifscCode"
                  value={form.ifscCode}
                  onChange={handleChange}
                  required
                  maxLength={11}
                  placeholder="SBIN0001234"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Bank Name *
                </label>
                <input
                  type="text"
                  name="bankName"
                  value={form.bankName}
                  onChange={handleChange}
                  required
                  placeholder="Issuing bank name"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Beneficiary"}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border bg-white p-3.5">
        <div className="relative sm:col-span-2">
          <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            placeholder="Search payee name, account #, UPI, IFSC, or owner customer..."
            className="w-full rounded-lg border border-gray-300 py-1.5 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={filters.transferChannel}
          onChange={(e) =>
            setFilters((p) => ({ ...p, transferChannel: e.target.value }))
          }
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
        >
          <option value="">All Channels</option>
          <option value="internal">Internal</option>
          <option value="neft">NEFT</option>
          <option value="rtgs">RTGS</option>
          <option value="imps">IMPS</option>
          <option value="upi">UPI</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((p) => ({ ...p, status: e.target.value }))
          }
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-6 text-center text-sm text-gray-500">
            Loading beneficiaries...
          </div>
        ) : beneficiaries.length === 0 ? (
          <div className="p-6 text-center text-sm text-gray-500">
            No matching beneficiaries found.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-4 py-3">Beneficiary</th>
                <th className="px-4 py-3">Owner Customer</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Account / UPI</th>
                <th className="px-4 py-3">Status & Cooling</th>
                {canManage && <th className="px-4 py-3">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {beneficiaries.map((b) => {
                const inCooling =
                  b.coolingPeriodEndsAt &&
                  new Date(b.coolingPeriodEndsAt).getTime() > renderNow;

                return (
                  <tr key={b._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {b.beneficiaryName}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-gray-900">
                        {b.customer?.fullName || "-"}
                      </div>
                      <div className="font-mono text-[11px] text-gray-500">
                        {b.customer?.customerCode || ""}
                        {b.customer?.homeBranch?.branchCode
                          ? ` • ${b.customer.homeBranch.branchCode}`
                          : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 uppercase text-xs font-semibold">
                      {b.transferChannel}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-700">
                      {b.transferChannel === "upi"
                        ? b.upiId
                        : b.transferChannel === "internal"
                          ? b.internalAccount?.accountNumber || b.accountNumber
                          : `${b.accountNumber} (${b.ifscCode} • ${b.bankName})`}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize font-medium ${
                            b.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {b.status}
                        </span>
                        {inCooling && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            Cooling Window
                          </span>
                        )}
                      </div>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStatus(b)}
                          className="flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs hover:bg-gray-50"
                        >
                          <Power size={13} />
                          {b.status === "active" ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
