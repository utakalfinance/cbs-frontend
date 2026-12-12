import { getStatusTone, STATUS_TONES } from "../../utils/statusStyles";

/**
 * Unified subtle banking status indicator with 6px dot and bordered tag.
 */
export default function StatusBadge({
  status,
  label,
  tone,
  className = "",
}) {
  const resolved = tone ? STATUS_TONES[tone] || STATUS_TONES.neutral : getStatusTone(status);
  const text = label ?? String(status || "-").replaceAll("_", " ");

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium capitalize leading-4 ${resolved.pill} ${className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${resolved.dot}`} />
      <span>{text}</span>
    </span>
  );
}
