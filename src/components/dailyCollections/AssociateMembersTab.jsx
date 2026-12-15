import StatusBadge from "../common/StatusBadge";

export default function AssociateMembersTab({
  associates,
  loading,
  canToggleAccess,
  onToggleAssociateAccess,
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
        Associate Members use their{" "}
        <strong>single NetBanking Portal login</strong> (for both their personal
        accounts and Daily Collections). Manage or reset portal passwords in{" "}
        <strong>Customers</strong>.
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading associate members...
          </div>
        ) : associates.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No Associate Members found in the shared Members database yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Member ID</th>
                  <th className="px-4 py-2.5">Associate Name</th>
                  <th className="px-4 py-2.5">Contact</th>
                  <th className="px-4 py-2.5">NetBanking Portal</th>
                  <th className="px-4 py-2.5">Daily Collection Access</th>
                  {canToggleAccess && (
                    <th className="px-4 py-2.5 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {associates.map((a) => (
                  <tr
                    key={a.key}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-blue-900">
                      {a.memberId || "—"}
                      {a.customerCode && (
                        <p className="text-[11px] font-normal text-slate-500">
                          {a.customerCode}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {a.name}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      <p>{a.email || "-"}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {a.mobile || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      {a.hasPortalLogin ? (
                        <StatusBadge
                          tone="success"
                          label={`Synced (${a.branchCode || "HO"})`}
                        />
                      ) : (
                        <StatusBadge
                          tone="warning"
                          label="Sync in Members first"
                        />
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        tone={a.collectionAccessEnabled ? "success" : "neutral"}
                        label={
                          a.collectionAccessEnabled ? "Enabled" : "Disabled"
                        }
                      />
                    </td>
                    {canToggleAccess && (
                      <td className="px-4 py-2.5 text-right">
                        {a.hasPortalLogin ? (
                          <button
                            type="button"
                            onClick={() => onToggleAssociateAccess(a)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-50"
                          >
                            {a.collectionAccessEnabled
                              ? "Disable Collection"
                              : "Enable Collection"}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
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
