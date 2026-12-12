import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import JournalForm from "../components/gl/JournalForm";
import {
  formatINR,
  formatNumericDate as formatDate,
} from "../utils/formatters";

export default function GeneralLedger() {
  const { can } = usePermission();
  const canManage = can("gl.manage");
  const canPost = can("gl.post");

  const [tab, setTab] = useState("coa"); // "coa" | "journals" | "trial-balance"
  const [accounts, setAccounts] = useState([]);
  const [journals, setJournals] = useState([]);
  const [journalPagination, setJournalPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [trialBalance, setTrialBalance] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showCreateGL, setShowCreateGL] = useState(false);
  const [newGL, setNewGL] = useState({
    accountCode: "",
    accountName: "",
    category: "assets",
    description: "",
  });

  const [showJournalModal, setShowJournalModal] = useState(false);
  const [selectedJournal, setSelectedJournal] = useState(null);
  const [reverseReason, setReverseReason] = useState("");
  const [selectedLedger, setSelectedLedger] = useState(null);

  const fetchCOA = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/gl/accounts", {
        params: { category: categoryFilter, search },
      });
      setAccounts(data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load Chart of Accounts");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  const fetchJournals = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError("");
        const { data } = await api.get("/gl/journals", {
          params: { page, limit: 10, search },
        });
        setJournals(data.data || []);
        setJournalPagination(
          data.pagination || { page: 1, totalPages: 1, total: 0 }
        );
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load journals");
      } finally {
        setLoading(false);
      }
    },
    [search]
  );

  const fetchTrialBalance = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/gl/trial-balance");
      setTrialBalance(data.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load Trial Balance");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        if (tab === "coa") {
          const { data } = await api.get("/gl/accounts", {
            params: { category: categoryFilter, search },
          });
          if (!cancelled) {
            setError("");
            setAccounts(data.data || []);
          }
        } else if (tab === "journals") {
          const { data } = await api.get("/gl/journals", {
            params: { page: 1, limit: 10, search },
          });
          if (!cancelled) {
            setError("");
            setJournals(data.data || []);
            setJournalPagination(
              data.pagination || { page: 1, totalPages: 1, total: 0 }
            );
          }
        } else {
          const { data } = await api.get("/gl/trial-balance");
          if (!cancelled) {
            setError("");
            setTrialBalance(data.data || null);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load ledger data");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tab, categoryFilter, search]);

  const handleSeedCOA = async () => {
    try {
      setError("");
      setMessage("");
      const { data } = await api.post("/gl/accounts/seed");
      setMessage(data.message);
      fetchCOA();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to seed GL accounts");
    }
  };

  const handleCreateGL = async (e) => {
    e.preventDefault();
    try {
      setError("");
      await api.post("/gl/accounts", newGL);
      setShowCreateGL(false);
      setNewGL({
        accountCode: "",
        accountName: "",
        category: "assets",
        description: "",
      });
      setMessage("GL account created successfully");
      fetchCOA();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create GL account");
    }
  };

  const openAccountLedger = async (glAccountId) => {
    try {
      setError("");
      const { data } = await api.get(`/gl/accounts/${glAccountId}/ledger`);
      setSelectedLedger(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load GL account ledger");
    }
  };

  const handleReverseJournal = async (e) => {
    e.preventDefault();
    if (!selectedJournal || !reverseReason.trim()) return;
    try {
      setError("");
      await api.patch(`/gl/journals/${selectedJournal._id}/reverse`, {
        reversalReason: reverseReason.trim(),
      });
      setSelectedJournal(null);
      setReverseReason("");
      setMessage("Journal entry reversed successfully");
      fetchJournals(journalPagination.page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reverse journal");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            General Ledger & Chart of Accounts
          </h1>
          <p className="text-sm text-gray-500">
            Double-entry GL accounts, balanced journal postings, and real-time trial balance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === "coa" && canManage && (
            <>
              <button
                type="button"
                onClick={handleSeedCOA}
                className="flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-sm hover:bg-gray-50"
              >
                <Sparkles size={15} />
                Seed Default COA
              </button>
              <button
                type="button"
                onClick={() => setShowCreateGL(true)}
                className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                <Plus size={16} />
                New GL Account
              </button>
            </>
          )}

          {tab === "journals" && canPost && (
            <button
              type="button"
              onClick={() => {
                fetchCOA();
                setShowJournalModal(true);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus size={16} />
              Post Journal Entry
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              tab === "coa"
                ? fetchCOA()
                : tab === "journals"
                  ? fetchJournals(journalPagination.page)
                  : fetchTrialBalance()
            }
            className="flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {[
          ["coa", "Chart of Accounts"],
          ["journals", "Journal Entries"],
          ["trial-balance", "Trial Balance"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === key
                ? "bg-blue-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {message}
        </div>
      )}

      {tab === "coa" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border bg-white p-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search account code or name..."
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">All Categories</option>
              <option value="assets">Assets</option>
              <option value="liabilities">Liabilities</option>
              <option value="equity">Equity</option>
              <option value="income">Income</option>
              <option value="expenses">Expenses</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-white">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Loading Chart of Accounts...
              </div>
            ) : accounts.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No GL accounts found. Click "Seed Default COA" to initialize standard banking accounts.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Account Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Normal Balance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Ledger</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {accounts.map((acc) => (
                    <tr key={acc._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono font-semibold text-gray-900">
                        {acc.accountCode}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {acc.accountName}
                        {acc.isSystem && (
                          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700">
                            System
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 capitalize">{acc.category}</td>
                      <td className="px-4 py-3 capitalize">{acc.normalBalance}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                            acc.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {acc.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openAccountLedger(acc._id)}
                          className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                        >
                          <BookOpen size={14} />
                          View Ledger
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {tab === "journals" && (
        <>
          <div className="overflow-x-auto rounded-xl border bg-white">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Loading journal entries...
              </div>
            ) : journals.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No journal entries posted yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Journal #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Narration</th>
                    <th className="px-4 py-3">Debits / Credits</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {journals.map((j) => (
                    <tr key={j._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {j.journalNumber}
                      </td>
                      <td className="px-4 py-3">{formatDate(j.entryDate)}</td>
                      <td className="px-4 py-3 capitalize">{j.sourceModule}</td>
                      <td className="px-4 py-3 max-w-xs truncate">
                        {j.narration}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {formatINR(j.totalDebit)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                            j.status === "posted"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {j.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedJournal(j)}
                          className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50"
                          title="Inspect journal"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {journalPagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                Page {journalPagination.page} of {journalPagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={journalPagination.page <= 1}
                  onClick={() => fetchJournals(journalPagination.page - 1)}
                  className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={
                    journalPagination.page >= journalPagination.totalPages
                  }
                  onClick={() => fetchJournals(journalPagination.page + 1)}
                  className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {tab === "trial-balance" && trialBalance && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2
                size={18}
                className={
                  trialBalance.isBalanced ? "text-green-600" : "text-red-600"
                }
              />
              <span>
                Trial Balance Status:{" "}
                <strong
                  className={
                    trialBalance.isBalanced ? "text-green-700" : "text-red-700"
                  }
                >
                  {trialBalance.isBalanced ? "Balanced" : "Out of Balance"}
                </strong>
              </span>
            </div>

            <div className="text-sm text-gray-700">
              Total Debits:{" "}
              <strong>{formatINR(trialBalance.grandTotalDebit)}</strong> • Total
              Credits: <strong>{formatINR(trialBalance.grandTotalCredit)}</strong>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Debit</th>
                  <th className="px-4 py-3 text-right">Credit</th>
                  <th className="px-4 py-3 text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {trialBalance.rows.map((row) => (
                  <tr key={row.glAccountId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-semibold">
                      {row.accountCode}
                    </td>
                    <td className="px-4 py-3">{row.accountName}</td>
                    <td className="px-4 py-3 capitalize">{row.category}</td>
                    <td className="px-4 py-3 text-right">
                      {formatINR(row.debit)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatINR(row.credit)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {formatINR(row.netBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 font-semibold">
                <tr>
                  <td colSpan={3} className="px-4 py-3">
                    Grand Total
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatINR(trialBalance.grandTotalDebit)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatINR(trialBalance.grandTotalCredit)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {trialBalance.isBalanced ? "Balanced" : "Mismatch"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {showCreateGL && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">Create GL Account</h2>
              <button
                onClick={() => setShowCreateGL(false)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateGL} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Account Code *
                </label>
                <input
                  type="text"
                  value={newGL.accountCode}
                  onChange={(e) =>
                    setNewGL((p) => ({ ...p, accountCode: e.target.value }))
                  }
                  required
                  placeholder="e.g. 4002"
                  className="w-full rounded-lg border p-2 text-sm uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Account Name *
                </label>
                <input
                  type="text"
                  value={newGL.accountName}
                  onChange={(e) =>
                    setNewGL((p) => ({ ...p, accountName: e.target.value }))
                  }
                  required
                  className="w-full rounded-lg border p-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Category *
                </label>
                <select
                  value={newGL.category}
                  onChange={(e) =>
                    setNewGL((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full rounded-lg border p-2 text-sm"
                >
                  <option value="assets">Assets</option>
                  <option value="liabilities">Liabilities</option>
                  <option value="equity">Equity</option>
                  <option value="income">Income</option>
                  <option value="expenses">Expenses</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Description
                </label>
                <input
                  type="text"
                  value={newGL.description}
                  onChange={(e) =>
                    setNewGL((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded-lg border p-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateGL(false)}
                  className="rounded-lg border px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showJournalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">Post Balanced Journal Entry</h2>
              <button
                onClick={() => setShowJournalModal(false)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <JournalForm
              glAccounts={accounts}
              onCancel={() => setShowJournalModal(false)}
              onSuccess={() => {
                setShowJournalModal(false);
                setMessage("Journal entry posted successfully");
                fetchJournals(1);
              }}
            />
          </div>
        </div>
      )}

      {selectedJournal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-semibold">
                  Journal {selectedJournal.journalNumber}
                </h2>
                <p className="text-xs text-gray-500">
                  {selectedJournal.narration}
                </p>
              </div>
              <button
                onClick={() => setSelectedJournal(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <table className="w-full text-left text-sm border rounded-lg overflow-hidden">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-3 py-2">GL Account</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {selectedJournal.lines.map((l, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2">
                      {l.glAccount?.accountCode} — {l.glAccount?.accountName}
                    </td>
                    <td className="px-3 py-2 capitalize">{l.entryType}</td>
                    <td className="px-3 py-2 text-right font-medium">
                      {formatINR((l.amountPaise || 0) / 100)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {canPost && selectedJournal.status === "posted" && (
              <form
                onSubmit={handleReverseJournal}
                className="space-y-2 border-t pt-3"
              >
                <label className="block text-xs font-medium text-gray-700">
                  Reversal Reason (posts contra journal)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={reverseReason}
                    onChange={(e) => setReverseReason(e.target.value)}
                    required
                    placeholder="Enter reason for reversal..."
                    className="flex-1 rounded-lg border p-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
                  >
                    <RotateCcw size={15} />
                    Reverse
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {selectedLedger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-semibold">
                  {selectedLedger.glAccount.accountCode} —{" "}
                  {selectedLedger.glAccount.accountName}
                </h2>
                <p className="text-xs text-gray-500">
                  Debits: {formatINR(selectedLedger.summary.debit)} • Credits:{" "}
                  {formatINR(selectedLedger.summary.credit)} • Net Balance:{" "}
                  <strong>{formatINR(selectedLedger.summary.netBalance)}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedLedger(null)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {selectedLedger.entries.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                No ledger entries posted to this GL account yet.
              </p>
            ) : (
              <table className="w-full text-left text-sm border rounded-lg overflow-hidden">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Journal #</th>
                    <th className="px-3 py-2">Narration</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {selectedLedger.entries.map((e, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2">{formatDate(e.entryDate)}</td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {e.journalNumber}
                      </td>
                      <td className="px-3 py-2">{e.description || e.narration}</td>
                      <td className="px-3 py-2 capitalize">{e.entryType}</td>
                      <td className="px-3 py-2 text-right font-medium">
                        {formatINR(e.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
