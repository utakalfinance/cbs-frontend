import { useCallback, useEffect, useState } from "react";
import { Eye, Plus, RefreshCw, Search } from "lucide-react";
import api from "../lib/api";
import usePermission from "../hooks/usePermission";
import { useToast } from "../hooks/useToast";
import FDForm from "../components/termDeposits/FDForm";
import RDForm from "../components/termDeposits/RDForm";
import FDDetails from "../components/termDeposits/FDDetails";
import RDDetails from "../components/termDeposits/RDDetails";
import TermDepositSchemeManager from "../components/termDeposits/TermDepositSchemeManager";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import SideDrawer from "../components/common/SideDrawer";
import StatusBadge from "../components/common/StatusBadge";
import UnderlineTabs from "../components/common/UnderlineTabs";
import {
  formatINR,
  formatNumericDate as formatDate,
} from "../utils/formatters";

export default function TermDeposits() {
  const { can } = usePermission();
  const toast = useToast();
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
    <div className="space-y-4">
      <PageHeader
        title="Fixed & Recurring Deposits"
        subtitle="Manage FD & RD schemes, documented interest maturity, installment tracking, and closures."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchItems(pagination.page)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>

            {canCreate && tab !== "schemes" && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus size={15} />
                {tab === "fd" ? "Open Fixed Deposit" : "Open Recurring Deposit"}
              </button>
            )}
          </>
        }
      />

      <UnderlineTabs
        activeTab={tab}
        onChange={(nextTab) => {
          setStatusFilter("");
          setTab(nextTab);
        }}
        tabs={[
          { id: "fd", label: "Fixed Deposits (FD)" },
          { id: "rd", label: "Recurring Deposits (RD)" },
          { id: "schemes", label: "Schemes & Rates" },
        ]}
      />

      {tab === "schemes" ? (
        <TermDepositSchemeManager />
      ) : (
        <>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-b border-slate-200 bg-slate-50/70 p-3.5">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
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
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs outline-none focus:border-blue-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-900"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="matured">Matured</option>
            <option value="premature_closed">Premature Closed</option>
            {tab === "fd" && <option value="renewed">Renewed</option>}
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading {tab === "fd" ? "Fixed Deposits" : "Recurring Deposits"}...
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No {tab === "fd" ? "Fixed Deposits" : "Recurring Deposits"} found.
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">
                  {tab === "fd" ? "FD Number" : "RD Number"}
                </th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5 text-right">
                  {tab === "fd" ? "Principal" : "Monthly"}
                </th>
                <th className="px-4 py-2.5">Rate / Tenure</th>
                <th className="px-4 py-2.5 text-right">Maturity</th>
                <th className="px-4 py-2.5">Maturity Date</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-blue-900">
                    {tab === "fd" ? item.fdNumber : item.rdNumber}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {item.customer?.fullName || "-"}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(
                      tab === "fd"
                        ? item.principalAmount
                        : item.monthlyInstallment
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600 tabular-nums">
                    {item.interestRate}% • {item.tenureMonths}m
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(item.maturityAmount)}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600 tabular-nums">
                    {formatDate(item.maturityDate)}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-50"
                      title="View certificate & manage"
                    >
                      <Eye size={13} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        <Pagination
          embedded
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          label={tab === "fd" ? "FDs" : "RDs"}
          disabled={loading}
          onPageChange={fetchItems}
        />
      </div>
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
                  toast.success("Fixed Deposit opened successfully.");
                }}
              />
            ) : (
              <RDForm
                onCancel={() => setShowCreate(false)}
                onSuccess={() => {
                  setShowCreate(false);
                  fetchItems(1);
                  toast.success("Recurring Deposit opened successfully.");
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
        </SideDrawer>
      )}
    </div>
  );
}
