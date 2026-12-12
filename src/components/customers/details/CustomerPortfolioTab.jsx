import { formatINR } from "./customerDetailsUtils";

export default function CustomerPortfolioTab({ loading360, portfolio }) {
  if (loading360) {
    return (
      <p className="text-sm text-gray-500 py-6 text-center">
        Loading 360° portfolio...
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">
          Linked Accounts ({portfolio.accounts.length})
        </h4>
        {portfolio.accounts.length === 0 ? (
          <p className="text-xs text-gray-500 border rounded-lg p-3">
            No accounts opened yet.
          </p>
        ) : (
          <div className="space-y-2">
            {portfolio.accounts.map((acc) => (
              <div
                key={acc._id}
                className="flex items-center justify-between rounded-lg border p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-gray-900">
                    {acc.accountNumber}
                  </p>
                  <p className="text-gray-500 capitalize">
                    {acc.accountType?.replace("_", " ")} • {acc.accountMode} •{" "}
                    {acc.status}
                  </p>
                </div>
                <p className="font-bold text-blue-900">
                  {formatINR(acc.balancePaise)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2">
            Fixed &amp; Recurring Deposits (
            {portfolio.fixedDeposits.length + portfolio.recurringDeposits.length})
          </h4>
          <div className="space-y-2">
            {portfolio.fixedDeposits.map((fd) => (
              <div
                key={fd._id}
                className="rounded-lg border p-2.5 text-xs flex justify-between"
              >
                <span>
                  FD {fd.fdNumber} ({fd.status})
                </span>
                <strong>{formatINR(fd.principalPaise)}</strong>
              </div>
            ))}
            {portfolio.recurringDeposits.map((rd) => (
              <div
                key={rd._id}
                className="rounded-lg border p-2.5 text-xs flex justify-between"
              >
                <span>
                  RD {rd.rdNumber} ({rd.status})
                </span>
                <strong>{formatINR(rd.monthlyInstallmentPaise)}/mo</strong>
              </div>
            ))}
            {portfolio.fixedDeposits.length +
              portfolio.recurringDeposits.length ===
              0 && (
              <p className="text-xs text-gray-500 border rounded-lg p-3">
                No term deposits.
              </p>
            )}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2">
            Loans ({portfolio.loans.length})
          </h4>
          <div className="space-y-2">
            {portfolio.loans.map((loan) => (
              <div
                key={loan._id}
                className="rounded-lg border p-2.5 text-xs flex justify-between"
              >
                <span>
                  {loan.loanNumber} ({loan.status})
                </span>
                <strong>
                  {formatINR(
                    loan.outstandingPrincipalPaise ?? loan.principalPaise
                  )}
                </strong>
              </div>
            ))}
            {portfolio.loans.length === 0 && (
              <p className="text-xs text-gray-500 border rounded-lg p-3">
                No loans on file.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
