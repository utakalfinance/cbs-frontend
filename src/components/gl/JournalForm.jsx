import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api from "../../lib/api";

const formatINR = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

const createEmptyLine = (entryType = "debit") => ({
  glAccount: "",
  entryType,
  amount: "",
  description: "",
});

const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `jrn-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function JournalForm({ glAccounts, onSuccess, onCancel }) {
  const activeAccounts = (glAccounts || []).filter(
    (acc) => acc.status === "active"
  );

  const [narration, setNarration] = useState("");
  const [entryDate, setEntryDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [lines, setLines] = useState([
    createEmptyLine("debit"),
    createEmptyLine("credit"),
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  const updateLine = (index, field, value) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, [field]: value } : line))
    );
  };

  const addLine = () => {
    setLines((prev) => [...prev, createEmptyLine("debit")]);
  };

  const removeLine = (index) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const totalDebits = lines.reduce(
    (sum, l) => sum + (l.entryType === "debit" ? Number(l.amount) || 0 : 0),
    0
  );
  const totalCredits = lines.reduce(
    (sum, l) => sum + (l.entryType === "credit" ? Number(l.amount) || 0 : 0),
    0
  );
  const isBalanced =
    totalDebits > 0 && Math.round(totalDebits * 100) === Math.round(totalCredits * 100);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isBalanced) {
      setError("Journal entry must balance: Total Debits must equal Total Credits.");
      return;
    }

    try {
      setSubmitting(true);
      const response = await api.post(
        "/gl/journals",
        {
          narration: narration.trim(),
          entryDate,
          lines: lines.map((l) => ({
            glAccount: l.glAccount,
            entryType: l.entryType,
            amount: l.amount,
            description: l.description.trim(),
          })),
        },
        {
          headers: { "Idempotency-Key": idempotencyKey },
        }
      );

      setIdempotencyKey(createIdempotencyKey());
      onSuccess?.(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to post journal entry");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Narration *
          </label>
          <input
            type="text"
            value={narration}
            onChange={(e) => setNarration(e.target.value)}
            required
            maxLength={300}
            placeholder="e.g. Service charge collection or capital injection"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Entry Date *
          </label>
          <input
            type="date"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            required
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-800">
            Journal Lines
          </span>
          <button
            type="button"
            onClick={addLine}
            className="flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
          >
            <Plus size={14} />
            Add Line
          </button>
        </div>

        {lines.map((line, index) => (
          <div
            key={index}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2.5"
          >
            <div className="sm:col-span-4">
              <select
                value={line.glAccount}
                onChange={(e) => updateLine(index, "glAccount", e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs"
              >
                <option value="">Select GL account</option>
                {activeAccounts.map((acc) => (
                  <option key={acc._id} value={acc._id}>
                    {acc.accountCode} — {acc.accountName}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <select
                value={line.entryType}
                onChange={(e) => updateLine(index, "entryType", e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs"
              >
                <option value="debit">Debit</option>
                <option value="credit">Credit</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <input
                type="number"
                value={line.amount}
                onChange={(e) => updateLine(index, "amount", e.target.value)}
                min="0.01"
                step="0.01"
                required
                placeholder="Amount"
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs"
              />
            </div>

            <div className="sm:col-span-3">
              <input
                type="text"
                value={line.description}
                onChange={(e) =>
                  updateLine(index, "description", e.target.value)
                }
                maxLength={200}
                placeholder="Line note (optional)"
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs"
              />
            </div>

            <div className="sm:col-span-1 flex items-center justify-end">
              <button
                type="button"
                disabled={lines.length <= 2}
                onClick={() => removeLine(index)}
                className="rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30"
                title="Remove line"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-gray-50 px-4 py-3 text-sm">
        <div className="flex gap-6">
          <span>
            Total Debits: <strong>{formatINR(totalDebits)}</strong>
          </span>
          <span>
            Total Credits: <strong>{formatINR(totalCredits)}</strong>
          </span>
        </div>

        <span
          className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
            isBalanced
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {isBalanced ? "Balanced" : "Unbalanced"}
        </span>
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
          disabled={submitting || !isBalanced}
          className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {submitting ? "Posting..." : "Post Journal"}
        </button>
      </div>
    </form>
  );
}
