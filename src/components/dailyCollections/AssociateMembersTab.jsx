export default function AssociateMembersTab({
  associates,
  loading,
  canToggleAccess,
  onToggleAssociateAccess,
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
        Associate Members use their{" "}
        <strong>single NetBanking Portal login</strong> (for both their personal
        accounts and Daily Collections). Manage or reset portal passwords in{" "}
        <strong>Customers</strong>.
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading associate members...
          </div>
        ) : associates.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No Associate Members found in the shared Members database yet.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">Member ID</th>
                <th className="px-4 py-3">Associate Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">NetBanking Portal</th>
                <th className="px-4 py-3">Daily Collection Access</th>
                {canToggleAccess && <th className="px-4 py-3">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {associates.map((a) => (
                <tr key={a.key} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-900">
                    {a.memberId || "—"}
                    {a.customerCode && (
                      <p className="text-[11px] font-normal text-gray-500">
                        {a.customerCode}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {a.name}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    <p>{a.email || "-"}</p>
                    <p>{a.mobile || "-"}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {a.hasPortalLogin ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-700">
                        Synced ({a.branchCode || "HO"})
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                        Sync in Members first
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs ${
                        a.collectionAccessEnabled
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {a.collectionAccessEnabled ? "Enabled" : "Disabled"}
                    </span>
                  </td>
                  {canToggleAccess && (
                    <td className="px-4 py-3">
                      {a.hasPortalLogin ? (
                        <button
                          type="button"
                          onClick={() => onToggleAssociateAccess(a)}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
                        >
                          {a.collectionAccessEnabled
                            ? "Disable Collection"
                            : "Enable Collection"}
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
