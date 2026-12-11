export default function AuditLogDetails({ log, onClose }) {
  if (!log) return null;

  const rows = [
    ["Event ID", log._id],
    [
      "Timestamp",
      log.createdAt ? new Date(log.createdAt).toLocaleString("en-IN") : "-",
    ],
    ["Actor", log.actorName || "Anonymous"],
    ["Actor Email", log.actorEmail || "-"],
    ["Employee ID", log.actorEmployeeId || "-"],
    ["Actor Role", log.actorRole?.replaceAll("_", " ")],
    ["Module", log.module?.replaceAll("_", " ")],
    ["Action", log.action],
    ["Method & Path", `${log.method} ${log.path}`],
    ["Status Code", String(log.statusCode)],
    ["Outcome", log.outcome],
    ["Target ID", log.targetId || "-"],
    ["IP Address", log.ipAddress || "-"],
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border bg-gray-50 p-4 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="border-b border-gray-200/70 pb-2">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="mt-0.5 font-medium text-gray-900 break-all">
              {value || "-"}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border p-3 text-sm">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
          Summary
        </p>
        <p className="text-gray-800">{log.summary || "-"}</p>
      </div>

      {log.userAgent && (
        <div className="rounded-xl border p-3 text-xs text-gray-600">
          <span className="font-semibold text-gray-700">User Agent: </span>
          <span className="break-all">{log.userAgent}</span>
        </div>
      )}

      {log.metadata && Object.keys(log.metadata).length > 0 && (
        <div className="rounded-xl border bg-gray-900 p-3 text-xs text-gray-100 overflow-x-auto">
          <p className="text-[11px] uppercase text-gray-400 mb-1">
            Sanitized Payload Metadata
          </p>
          <pre className="whitespace-pre-wrap break-words font-mono">
            {JSON.stringify(log.metadata, null, 2)}
          </pre>
        </div>
      )}

      {onClose && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
