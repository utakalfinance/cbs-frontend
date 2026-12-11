import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import api from "../../lib/api";

const formatINR = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const addMonths = (startDate, months) => {
  const dt = new Date(startDate);
  const day = dt.getDate();
  dt.setMonth(dt.getMonth() + months);
  if (dt.getDate() < day) {
    dt.setDate(0);
  }
  return dt;
};

export default function RDForm({ onSuccess, onCancel }) {
  const [customers, setCustomers] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [selectedSchemeCode, setSelectedSchemeCode] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [form, setForm] = useState({
    customerId: "",
    monthlyInstallment: "",
    interestRate: "7.25",
    tenureMonths: "12",
    payFirstInstallment: true,
    nomineeName: "",
    nomineeRelationship: "",
  });
  const [nowTimestamp] = useState(() => Date.now());
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/term-deposits/products", {
        params: { depositType: "rd", status: "active" },
      })
      .then((res) => setSchemes(res.data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setLoadingCustomers(true);
        const { data } = await api.get("/customers", {
          params: {
            status: "active",
            kycStatus: "verified",
            page: 1,
            limit: 50,
            search: customerSearch.trim() || undefined,
          },
        });
        if (!cancelled) {
          setCustomers(data.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load customers");
        }
      } finally {
        if (!cancelled) {
          setLoadingCustomers(false);
          setInitialLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  const preview = useMemo(() => {
    const monthlyNum = Number(form.monthlyInstallment);
    const rate = Number(form.interestRate);
    const tenure = Number.parseInt(form.tenureMonths, 10);

    if (
      !Number.isFinite(monthlyNum) ||
      monthlyNum < 1 ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 30 ||
      !Number.isInteger(tenure) ||
      tenure < 1 ||
      tenure > 120 ||
      String(form.tenureMonths).trim() !== String(tenure)
    ) {
      return null;
    }

    const monthlyPaise = Math.round(monthlyNum * 100);
    if (monthlyPaise < 100) return null;

    let maturityFloat = 0;
    for (let month = 1; month <= tenure; month += 1) {
      const remainingMonths = tenure - month + 1;
      maturityFloat +=
        monthlyPaise * Math.pow(1 + rate / 400, remainingMonths / 3);
    }

    const totalDepositedPaise = monthlyPaise * tenure;
    const maturityPaise = Math.round(maturityFloat);
    const interestPaise = Math.max(0, maturityPaise - totalDepositedPaise);

    return {
      totalDeposited: totalDepositedPaise / 100,
      interest: interestPaise / 100,
      maturityAmount: maturityPaise / 100,
      maturityDate: addMonths(nowTimestamp, tenure),
    };
  }, [form.monthlyInstallment, form.interestRate, form.tenureMonths, nowTimestamp]);

  const hasNomineeName = form.nomineeName.trim().length > 0;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      const next = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
      if (name === "nomineeName" && !value.trim()) {
        next.nomineeRelationship = "";
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const payload = {
      customerId: form.customerId,
      monthlyInstallment: form.monthlyInstallment,
      interestRate: Number(form.interestRate),
      tenureMonths: Number.parseInt(form.tenureMonths, 10),
      payFirstInstallment: form.payFirstInstallment,
      ...(hasNomineeName
        ? {
            nominee: {
              name: form.nomineeName.trim(),
              relationship: form.nomineeRelationship,
            },
          }
        : {}),
    };

    try {
      setSubmitting(true);
      const { data } = await api.post("/term-deposits/rd", payload);
      onSuccess?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to open Recurring Deposit"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (initialLoading) {
    return (
      <p className="p-4 text-sm text-gray-500">Loading verified customers...</p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-gray-700">
            Customer *
          </label>
          <span className="text-xs text-gray-500">KYC-verified active customers</span>
        </div>

        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-3 text-gray-400"
          />
          <input
            type="text"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder="Filter by name, customer code, or phone..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          name="customerId"
          value={form.customerId}
          onChange={handleChange}
          required
          className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
        >
          <option value="">
            {loadingCustomers
              ? "Searching customers..."
              : customers.length === 0
              ? "No verified active customers found"
              : "Select KYC-verified customer"}
          </option>
          {customers.map((c) => (
            <option key={c._id} value={c._id}>
              {c.fullName} — {c.customerCode}
            </option>
          ))}
        </select>
      </div>

      {schemes.length > 0 && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            RD Scheme Preset (Optional)
          </label>
          <select
            value={selectedSchemeCode}
            onChange={(e) => {
              const code = e.target.value;
              setSelectedSchemeCode(code);
              const found = schemes.find((s) => s.productCode === code);
              if (found) {
                setForm((prev) => ({
                  ...prev,
                  interestRate: String(found.interestRate),
                  tenureMonths: String(found.tenureMonths),
                }));
              }
            }}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          >
            <option value="">Custom rate &amp; tenure...</option>
            {schemes.map((s) => (
              <option key={s._id} value={s.productCode}>
                {s.productCode} — {s.productName} ({s.interestRate}% • {s.tenureMonths}m)
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Monthly Installment (INR) *
          </label>
          <input
            type="number"
            name="monthlyInstallment"
            value={form.monthlyInstallment}
            onChange={handleChange}
            min="1"
            step="0.01"
            required
            placeholder="e.g. 5000"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Rate (% p.a.) *
          </label>
          <input
            type="number"
            name="interestRate"
            value={form.interestRate}
            onChange={handleChange}
            min="0"
            max="30"
            step="0.01"
            required
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Tenure (Months) *
          </label>
          <input
            type="number"
            name="tenureMonths"
            value={form.tenureMonths}
            onChange={handleChange}
            min="1"
            max="120"
            required
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>
      </div>

      {preview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <div>
            <p className="text-xs text-emerald-800/80">Total Deposits</p>
            <p className="mt-0.5 text-sm font-semibold text-emerald-950">
              {formatINR(preview.totalDeposited)}
            </p>
          </div>
          <div>
            <p className="text-xs text-emerald-800/80">Estimated Interest</p>
            <p className="mt-0.5 text-sm font-semibold text-emerald-950">
              {formatINR(preview.interest)}
            </p>
          </div>
          <div>
            <p className="text-xs text-emerald-800/80">Estimated Maturity</p>
            <p className="mt-0.5 text-sm font-semibold text-emerald-950">
              {formatINR(preview.maturityAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-emerald-800/80">Maturity Date</p>
            <p className="mt-0.5 text-sm font-semibold text-emerald-950">
              {formatDate(preview.maturityDate)}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Nominee Name
          </label>
          <input
            type="text"
            name="nomineeName"
            value={form.nomineeName}
            onChange={handleChange}
            placeholder="Optional"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Nominee Relationship
          </label>
          <select
            name="nomineeRelationship"
            value={form.nomineeRelationship}
            onChange={handleChange}
            disabled={!hasNomineeName}
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm disabled:bg-gray-100 disabled:text-gray-400"
          >
            <option value="">
              {hasNomineeName ? "Select relationship" : "Enter nominee name first"}
            </option>
            <option value="spouse">Spouse</option>
            <option value="son">Son</option>
            <option value="daughter">Daughter</option>
            <option value="father">Father</option>
            <option value="mother">Mother</option>
            <option value="brother">Brother</option>
            <option value="sister">Sister</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          name="payFirstInstallment"
          checked={form.payFirstInstallment}
          onChange={handleChange}
        />
        Collect &amp; post Installment #1 immediately
      </label>

      <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
        Generates a monthly installment schedule on the server and computes maturity using quarterly compounding and integer-paise rounding (GL 2003 RD Liability).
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
          disabled={submitting || !form.customerId}
          className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {submitting ? "Opening..." : "Open Recurring Deposit"}
        </button>
      </div>
    </form>
  );
}
