import { useMemo, useState } from "react";
import { Download, RotateCcw, SlidersHorizontal } from "lucide-react";

const formatINR = (rupees = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(rupees) || 0);

const formatPct = (val = 0) => `${(Number(val) || 0).toFixed(2)}%`;

export default function SpreadMarginReport({
  data,
  canExport = false,
  exporting = false,
  onExportCsv,
}) {
  const [simInputs, setSimInputs] = useState(null);
  const [simOutputs, setSimOutputs] = useState(null);
  const [viewMode, setViewMode] = useState("unit"); // "unit" | "portfolio"

  const baseInputs = data?.unitEconomics?.inputs || [];
  const baseOutputs = data?.unitEconomics?.outputs || [];

  const activeInputs = simInputs || baseInputs;
  const activeOutputs = simOutputs || baseOutputs;
  const isSimulated = Boolean(simInputs || simOutputs);

  const unitCalc = useMemo(() => {
    const includedInputs = activeInputs.filter((r) => r.included !== false);
    const includedOutputs = activeOutputs.filter((r) => r.included !== false);

    const inCount = includedInputs.length || 1;
    const totalInInterest = includedInputs.reduce(
      (s, r) => s + Number(r.interestPercent || 0),
      0
    );
    const totalInComm = includedInputs.reduce(
      (s, r) => s + Number(r.commissionPercent || 0),
      0
    );
    const avgInInterest = includedInputs.length ? totalInInterest / inCount : 0;
    const avgInComm = includedInputs.length ? totalInComm / inCount : 0;
    const avgCostPer100 = avgInInterest + avgInComm;

    const outCount = includedOutputs.length || 1;
    const totalOutInterest = includedOutputs.reduce(
      (s, r) => s + Number(r.interestPercent || 0),
      0
    );
    const totalOutComm = includedOutputs.reduce(
      (s, r) => s + Number(r.commissionPercent || 0),
      0
    );
    const totalOutFee = includedOutputs.reduce(
      (s, r) => s + Number(r.processingFeePercent || 0),
      0
    );
    const totalOutNet = totalOutInterest - totalOutComm;
    const avgOutGross = includedOutputs.length ? totalOutInterest / outCount : 0;
    const avgOutComm = includedOutputs.length ? totalOutComm / outCount : 0;
    const avgOutNet = includedOutputs.length ? totalOutNet / outCount : 0;
    const avgOutFee = includedOutputs.length ? totalOutFee / outCount : 0;
    const avgTotalYield = avgOutNet + avgOutFee;

    return {
      includedInCount: includedInputs.length,
      totalCollection: includedInputs.length * 100,
      totalInInterest,
      totalInComm,
      totalCostAll: totalInInterest + totalInComm,
      avgInInterest,
      avgInComm,
      avgCostPer100,
      includedOutCount: includedOutputs.length,
      totalLoanPaid: includedOutputs.length * 100,
      totalOutInterest,
      totalOutComm,
      totalOutNet,
      totalOutFee,
      avgOutGross,
      avgOutComm,
      avgOutNet,
      avgOutFee,
      avgTotalYield,
      interestSpread: avgOutNet - avgCostPer100,
      totalSpreadWithFees: avgTotalYield - avgCostPer100,
    };
  }, [activeInputs, activeOutputs]);

  const updateInputRow = (idx, field, val) => {
    const base = (simInputs || baseInputs).map((r) => ({ ...r }));
    base[idx][field] = val;
    setSimInputs(base);
  };

  const updateOutputRow = (idx, field, val) => {
    const base = (simOutputs || baseOutputs).map((r) => ({ ...r }));
    base[idx][field] = val;
    setSimOutputs(base);
  };

  const resetSimulator = () => {
    setSimInputs(null);
    setSimOutputs(null);
  };

  const portfolio = data?.actualPortfolio || {};
  const pSummary = portfolio.summary || {};

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("unit")}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              viewMode === "unit"
                ? "bg-blue-900 text-white"
                : "border bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            Per-₹100 Unit Economics &amp; Simulator
          </button>
          <button
            type="button"
            onClick={() => setViewMode("portfolio")}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              viewMode === "portfolio"
                ? "bg-blue-900 text-white"
                : "border bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            Live Weighted Portfolio Spread
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isSimulated && viewMode === "unit" && (
            <button
              type="button"
              onClick={resetSimulator}
              className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              <RotateCcw size={14} />
              Reset to Live Rates
            </button>
          )}
          {canExport && (
            <button
              type="button"
              disabled={exporting}
              onClick={() => onExportCsv?.("spread-margin")}
              className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Download size={14} />
              Export Rate Card CSV
            </button>
          )}
        </div>
      </div>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            {viewMode === "unit"
              ? "Avg Deposit Cost (per ₹100)"
              : "Weighted Cost of Deposits"}
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {formatPct(
              viewMode === "unit"
                ? unitCalc.avgCostPer100
                : pSummary.weightedTotalCostOfFundsPercent
            )}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {viewMode === "unit"
              ? `${formatPct(unitCalc.avgInInterest)} int + ${formatPct(unitCalc.avgInComm)} comm`
              : `${formatPct(pSummary.weightedDepositInterestPercent)} int + ${formatPct(
                  pSummary.weightedDepositCommissionPercent
                )} comm`}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            {viewMode === "unit"
              ? "Avg Net Loan Yield (per ₹100)"
              : "Weighted Loan Net Yield"}
          </p>
          <p className="mt-1 text-2xl font-bold text-blue-900">
            {formatPct(
              viewMode === "unit"
                ? unitCalc.avgTotalYield
                : (pSummary.weightedLoanNetYieldPercent || 0) +
                    (pSummary.weightedLoanProcessingFeePercent || 0)
            )}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {viewMode === "unit"
              ? `${formatPct(unitCalc.avgOutNet)} net int + ${formatPct(unitCalc.avgOutFee)} fee`
              : `${formatPct(pSummary.weightedLoanNetYieldPercent)} net int + ${formatPct(
                  pSummary.weightedLoanProcessingFeePercent
                )} fee`}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            Net Interest Spread (Excl. Fees)
          </p>
          {(() => {
            const val =
              viewMode === "unit"
                ? unitCalc.interestSpread
                : pSummary.weightedSpreadInterestOnlyPercent || 0;
            return (
              <p
                className={`mt-1 text-2xl font-bold ${
                  val >= 0 ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {val >= 0 ? "+" : ""}
                {formatPct(val)}
              </p>
            );
          })()}
          <p className="mt-1 text-xs text-gray-500">
            Loan net interest minus deposit cost
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            Total Spread (Incl. Processing Fee)
          </p>
          {(() => {
            const val =
              viewMode === "unit"
                ? unitCalc.totalSpreadWithFees
                : pSummary.weightedSpreadWithFeesPercent || 0;
            return (
              <p
                className={`mt-1 text-2xl font-bold ${
                  val >= 0 ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {val >= 0 ? "+" : ""}
                {formatPct(val)}
              </p>
            );
          })()}
          <p className="mt-1 text-xs text-gray-500">
            CD Ratio: {formatPct(pSummary.creditDepositRatioPercent)} •{" "}
            {isSimulated && viewMode === "unit" ? "Simulated" : "Live config"}
          </p>
        </div>
      </div>

      {viewMode === "unit" ? (
        <div className="space-y-6">
          <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
            <SlidersHorizontal size={15} className="shrink-0" />
            <span>
              <strong>Interactive What-If Mode:</strong> Edit any Interest %, Commission %, or Processing Fee % below (or toggle schemes on/off) to simulate your per-₹100 margin before updating rates in product settings.
            </span>
          </div>

          {/* INPUT TABLE (DEPOSITS) */}
          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  INPUT — Cost of Funds per ₹100 Collection (Deposits)
                </h3>
                <p className="text-xs text-gray-500">
                  Active Savings, Current, RD &amp; FD schemes ({unitCalc.includedInCount} included)
                </p>
              </div>
              <span className="text-xs font-semibold text-amber-800">
                Avg Cost: ₹{unitCalc.avgCostPer100.toFixed(4)} / ₹100
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs text-gray-600">
                  <tr>
                    <th className="px-4 py-2.5">Include</th>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-right">Collection</th>
                    <th className="px-4 py-2.5 text-right">% Paid (Int)</th>
                    <th className="px-4 py-2.5 text-right">Interest Amt</th>
                    <th className="px-4 py-2.5 text-right">Commission %</th>
                    <th className="px-4 py-2.5 text-right">Total Cost / ₹100</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {activeInputs.map((row, idx) => {
                    const included = row.included !== false;
                    const rowCost =
                      Number(row.interestPercent || 0) +
                      Number(row.commissionPercent || 0);
                    return (
                      <tr
                        key={row.id || row.productCode}
                        className={included ? "hover:bg-gray-50" : "bg-gray-50/70 opacity-50"}
                      >
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={included}
                            onChange={(e) =>
                              updateInputRow(idx, "included", e.target.checked)
                            }
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="font-mono text-xs font-semibold text-blue-900">
                            {row.productCode}
                          </span>
                          <span className="ml-2 text-xs text-gray-700">
                            {row.productName}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-600">
                          {row.category}
                          {row.tenureMonths ? ` (${row.tenureMonths}m)` : ""}
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs font-mono">
                          ₹100.00
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="30"
                            value={row.interestPercent}
                            onChange={(e) =>
                              updateInputRow(idx, "interestPercent", e.target.value)
                            }
                            className="w-20 rounded border px-2 py-1 text-right text-xs"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs font-medium">
                          {Number(row.interestPercent || 0).toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="25"
                            value={row.commissionPercent}
                            onChange={(e) =>
                              updateInputRow(idx, "commissionPercent", e.target.value)
                            }
                            className="w-20 rounded border px-2 py-1 text-right text-xs"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-amber-800">
                          {rowCost.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 bg-amber-50/50 text-xs font-semibold text-gray-800">
                  <tr>
                    <td colSpan={3} className="px-4 py-2.5">
                      Total ({unitCalc.includedInCount} schemes)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      ₹{unitCalc.totalCollection.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">—</td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.totalInInterest.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.totalInComm.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-amber-900">
                      {unitCalc.totalCostAll.toFixed(2)}
                    </td>
                  </tr>
                  <tr className="bg-amber-100/60">
                    <td colSpan={3} className="px-4 py-2.5">
                      Average Cost per ₹100 Collection
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">₹100.00</td>
                    <td className="px-4 py-2.5 text-right">—</td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.avgInInterest.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.avgInComm.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-amber-950">
                      {unitCalc.avgCostPer100.toFixed(4)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* OUTPUT TABLE (LOANS) */}
          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  OUTPUT — Revenue Generated per ₹100 Lent (Loans)
                </h3>
                <p className="text-xs text-gray-500">
                  Active Loan Products ({unitCalc.includedOutCount} included)
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-800">
                Avg Yield: ₹{unitCalc.avgTotalYield.toFixed(4)} / ₹100
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs text-gray-600">
                  <tr>
                    <th className="px-4 py-2.5">Include</th>
                    <th className="px-4 py-2.5">Loan Product</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5 text-right">Loan Paid</th>
                    <th className="px-4 py-2.5 text-right">Interest %</th>
                    <th className="px-4 py-2.5 text-right">Commission %</th>
                    <th className="px-4 py-2.5 text-right">Net Int (Int − Comm)</th>
                    <th className="px-4 py-2.5 text-right">Processing Fee %</th>
                    <th className="px-4 py-2.5 text-right">Total Yield / ₹100</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {activeOutputs.map((row, idx) => {
                    const included = row.included !== false;
                    const netInt =
                      Number(row.interestPercent || 0) -
                      Number(row.commissionPercent || 0);
                    const totalYield = netInt + Number(row.processingFeePercent || 0);
                    return (
                      <tr
                        key={row.id || row.productCode}
                        className={included ? "hover:bg-gray-50" : "bg-gray-50/70 opacity-50"}
                      >
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={included}
                            onChange={(e) =>
                              updateOutputRow(idx, "included", e.target.checked)
                            }
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="font-mono text-xs font-semibold text-blue-900">
                            {row.productCode}
                          </span>
                          <span className="ml-2 text-xs text-gray-700">
                            {row.productName}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs capitalize text-gray-600">
                          {row.loanType}
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs font-mono">
                          ₹100.00
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="48"
                            value={row.interestPercent}
                            onChange={(e) =>
                              updateOutputRow(idx, "interestPercent", e.target.value)
                            }
                            className="w-20 rounded border px-2 py-1 text-right text-xs"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="25"
                            value={row.commissionPercent}
                            onChange={(e) =>
                              updateOutputRow(idx, "commissionPercent", e.target.value)
                            }
                            className="w-20 rounded border px-2 py-1 text-right text-xs"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs font-semibold text-blue-900">
                          {netInt.toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="10"
                            value={row.processingFeePercent}
                            onChange={(e) =>
                              updateOutputRow(idx, "processingFeePercent", e.target.value)
                            }
                            className="w-20 rounded border px-2 py-1 text-right text-xs"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                          {totalYield.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 bg-emerald-50/50 text-xs font-semibold text-gray-800">
                  <tr>
                    <td colSpan={3} className="px-4 py-2.5">
                      Total ({unitCalc.includedOutCount} loan products)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      ₹{unitCalc.totalLoanPaid.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.totalOutInterest.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.totalOutComm.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.totalOutNet.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.totalOutFee.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-emerald-900">
                      {(unitCalc.totalOutNet + unitCalc.totalOutFee).toFixed(2)}
                    </td>
                  </tr>
                  <tr className="bg-emerald-100/60">
                    <td colSpan={3} className="px-4 py-2.5">
                      Average Revenue Generated per ₹100 Loan
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">₹100.00</td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.avgOutGross.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.avgOutComm.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.avgOutNet.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {unitCalc.avgOutFee.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-emerald-950">
                      {unitCalc.avgTotalYield.toFixed(4)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="border-b bg-gray-50 px-4 py-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Actual Deposit Mix (Weighted Cost)
                </h3>
                <p className="text-xs text-gray-500">
                  Total Active Deposits: {formatINR(pSummary.totalDeposits)}
                </p>
              </div>
              <span className="text-xs font-semibold text-amber-800">
                {formatPct(pSummary.weightedTotalCostOfFundsPercent)}
              </span>
            </div>

            {(portfolio.depositMix || []).length === 0 ? (
              <p className="p-6 text-sm text-gray-500">
                No active deposit balances recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-4 py-2.5">Scheme</th>
                      <th className="px-4 py-2.5 text-right">Balance</th>
                      <th className="px-4 py-2.5 text-right">Share</th>
                      <th className="px-4 py-2.5 text-right">Int %</th>
                      <th className="px-4 py-2.5 text-right">Comm %</th>
                      <th className="px-4 py-2.5 text-right">Cost %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {portfolio.depositMix.map((d) => (
                      <tr key={d.key}>
                        <td className="px-4 py-2.5 font-medium text-gray-900">
                          {d.label}
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium">
                          {formatINR(d.balance)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {formatPct(d.sharePercent)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {formatPct(d.interestRate)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {formatPct(d.commissionPercent)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-amber-800">
                          {formatPct(d.totalCostPercent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="border-b bg-gray-50 px-4 py-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Actual Loan Portfolio Mix (Weighted Yield)
                </h3>
                <p className="text-xs text-gray-500">
                  Total Disbursed Outstanding: {formatINR(pSummary.totalLoansOutstanding)}
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-800">
                {formatPct(
                  (pSummary.weightedLoanNetYieldPercent || 0) +
                    (pSummary.weightedLoanProcessingFeePercent || 0)
                )}
              </span>
            </div>

            {(portfolio.loanMix || []).length === 0 ? (
              <p className="p-6 text-sm text-gray-500">
                No disbursed loans recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-4 py-2.5">Product</th>
                      <th className="px-4 py-2.5 text-right">Outstanding</th>
                      <th className="px-4 py-2.5 text-right">Share</th>
                      <th className="px-4 py-2.5 text-right">Rate %</th>
                      <th className="px-4 py-2.5 text-right">Comm %</th>
                      <th className="px-4 py-2.5 text-right">Fee %</th>
                      <th className="px-4 py-2.5 text-right">Net Int %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {portfolio.loanMix.map((l) => (
                      <tr key={l.key}>
                        <td className="px-4 py-2.5 font-medium text-gray-900">
                          {l.label} ({l.count})
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium">
                          {formatINR(l.outstanding)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {formatPct(l.sharePercent)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {formatPct(l.interestRate)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {formatPct(l.commissionPercent)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {formatPct(l.processingFeePercent)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                          {formatPct(l.netYieldPercent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
