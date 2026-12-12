import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, RefreshCw, Search } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import FDForm from "../components/termDeposits/FDForm";
import RDForm from "../components/termDeposits/RDForm";
import FDDetails from "../components/termDeposits/FDDetails";
import RDDetails from "../components/termDeposits/RDDetails";
import TermDepositSchemeManager from "../components/termDeposits/TermDepositSchemeManager";
import SideDrawer from "../components/common/SideDrawer";
import {
  formatINR,
  formatNumericDate as formatDate,
} from "../utils/formatters";
import { TERM_DEPOSIT_STATUS_STYLES as statusStyles } from "../utils/statusStyles";

export default function TermDeposits() {
  const { can } = usePermission();
  const canCreate = can("term_deposits.create");

  const [tab, setTab] = useState("fd"); // "fd" | "rd"
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchItems = useCallback(
    async (page = 1) => {
      if (tab === "schemes") return;
      try {
        setLoading(true);
        setError("");
        const endpoint =
          tab === "fd" ? "/term-deposits/fd" : "/term-deposits/rd";
        const { data } = await api.get(endpoint, {
          params: { page, limit: 10, search, status: statusFilter },
        });
        setItems(data.data || []);
        setPagination(
          data.pagination || { page: 1, totalPages: 1, total: 0 }
        );
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load term deposits"
        );
      } finally {
        setLoading(false);
      }
    },
    [tab, search, statusFilter]
  );

  useEffect(() => {
    if (tab === "schemes") return;
    let cancelled = false;

    (async () => {
      try {
        const endpoint =
          tab === "fd" ? "/term-deposits/fd" : "/term-deposits/rd";
        const { data } = await api.get(endpoint, {
          params: { page: 1, limit: 10, search, status: statusFilter },
        });
        if (!cancelled) {
          setError("");
          setSelectedItem(null);
          setItems(data.data || []);
          setPagination(
            data.pagination || { page: 1, totalPages: 1, total: 0 }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load term deposits"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tab, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Fixed & Recurring Deposits
          </h1>
          <p className="text-sm text-gray-500">
            Manage FD & RD schemes, documented interest maturity, installment tracking, and closures.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchItems(pagination.page)}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canCreate && tab !== "schemes" && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus size={16} />
              {tab === "fd" ? "Open Fixed Deposit" : "Open Recurring Deposit"}
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("");
            setTab("fd");
          }}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "fd"
              ? "bg-blue-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Fixed Deposits (FD)
        </button>
        <button
          type="button"
          onClick={() => {
            setStatusFilter("");
            setTab("rd");
          }}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "rd"
              ? "bg-blue-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Recurring Deposits (RD)
        </button>
        <button
          type="button"
          onClick={() => {
            setStatusFilter("");
            setTab("schemes");
          }}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "schemes"
              ? "bg-blue-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Schemes &amp; Rates
        </button>
      </div>

      {tab === "schemes" ? (
        <TermDepositSchemeManager />
      ) : (
        <>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border bg-white p-4">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-3 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === "fd"
                ? "Search FD number or receipt..."
                : "Search RD number or receipt..."
            }
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="matured">Matured</option>
          <option value="premature_closed">Premature Closed</option>
          {tab === "fd" && <option value="renewed">Renewed</option>}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading {tab === "fd" ? "Fixed Deposits" : "Recurring Deposits"}...
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No {tab === "fd" ? "Fixed Deposits" : "Recurring Deposits"} found.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">
                  {tab === "fd" ? "FD Number" : "RD Number"}
                </th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">
                  {tab === "fd" ? "Principal" : "Monthly"}
                </th>
                <th className="px-4 py-3">Rate / Tenure</th>
                <th className="px-4 py-3">Maturity</th>
                <th className="px-4 py-3">Maturity Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item) => (
                <tr key={item._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {tab === "fd" ? item.fdNumber : item.rdNumber}
                  </td>
                  <td className="px-4 py-3">{item.customer?.fullName || "-"}</td>
                  <td className="px-4 py-3 font-medium">
                    {formatINR(
                      tab === "fd"
                        ? item.principalAmount
                        : item.monthlyInstallment
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {item.interestRate}% • {item.tenureMonths}m
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {formatINR(item.maturityAmount)}
                  </td>
                  <td className="px-4 py-3">{formatDate(item.maturityDate)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                        statusStyles[item.status] || ""
                      }`}
                    >
                      {item.status?.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50"
                      title="View certificate & manage"
                    >
                      <Eye size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => fetchItems(pagination.page - 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchItems(pagination.page + 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
        </>
      )}

      {showCreate && (
        <SideDrawer
          maxWidth="max-w-2xl"
          title={tab === "fd" ? "Open Fixed Deposit" : "Open Recurring Deposit"}
          subtitle={
            tab === "fd"
              ? "Configure lump-sum FD principal, tenure, interest rate, and nominee."
              : "Configure monthly RD installment, tenure, interest rate, and nominee."
          }
          onClose={() => setShowCreate(false)}
        >
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs">
            {tab === "fd" ? (
              <FDForm
                onCancel={() => setShowCreate(false)}
                onSuccess={() => {
                  setShowCreate(false);
                  fetchItems(1);
                }}
              />
            ) : (
              <RDForm
                onCancel={() => setShowCreate(false)}
                onSuccess={() => {
                  setShowCreate(false);
                  fetchItems(1);
                }}
              />
            )}
          </div>
        </SideDrawer>
      )}

      {selectedItem && (
        <SideDrawer
          maxWidth="max-w-4xl"
          title={
            tab === "fd"
              ? "Fixed Deposit Details"
              : "Recurring Deposit Details"
          }
          subtitle={`${selectedItem.fdNumber || selectedItem.rdNumber || ""}${selectedItem.customer?.fullName ? ` • ${selectedItem.customer.fullName}` : ""}`}
          onClose={() => setSelectedItem(null)}
        >
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs">
            {tab === "fd" ? (
              <FDDetails
                fd={selectedItem}
                onUpdated={(updated) => {
                  setSelectedItem(updated);
                  fetchItems(pagination.page);
                }}
                onClose={() => setSelectedItem(null)}
              />
            ) : (
              <RDDetails
                rd={selectedItem}
                onUpdated={(updated) => {
                  setSelectedItem(updated);
                  fetchItems(pagination.page);
                }}
                onClose={() => setSelectedItem(null)}
              />
            )}
          </div>
        </SideDrawer>
      )}
    </div>
  );
}
