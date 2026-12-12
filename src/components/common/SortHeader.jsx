import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

/**
 * Sortable table header button for client-side column sorting.
 */
export default function SortHeader({
  label,
  field,
  sortBy,
  sortDir,
  onSort,
  align = "left",
}) {
  const active = sortBy === field;
  const Icon = !active ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
        active ? "text-blue-900" : "text-slate-500 hover:text-slate-800"
      } ${align === "right" ? "ml-auto justify-end" : ""}`}
    >
      <span>{label}</span>
      <Icon size={12} className={active ? "text-blue-900" : "text-slate-400"} />
    </button>
  );
}
