import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Shared table pagination bar supporting both `totalPages` and `pages` API shapes.
 */
export default function Pagination({
  page = 1,
  totalPages: propTotalPages,
  pages,
  total,
  label = "records",
  disabled = false,
  onPageChange,
  embedded = false,
}) {
  const resolvedTotalPages = Number(propTotalPages ?? pages ?? 1);
  if (resolvedTotalPages <= 1 && !total) return null;

  const currentPage = Number(page || 1);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 ${
        embedded
          ? "border-t border-slate-200 bg-slate-50/60 px-4 py-2.5"
          : "rounded-lg border border-slate-200 bg-white px-4 py-2.5"
      }`}
    >
      <span className="tabular-nums">
        Page <strong className="text-slate-900">{currentPage}</strong> of{" "}
        <strong className="text-slate-900">{Math.max(1, resolvedTotalPages)}</strong>
        {typeof total === "number" && (
          <span className="text-slate-500">
            {" "}
            • {total} {label}
          </span>
        )}
      </span>

      {resolvedTotalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
          >
            <ChevronLeft size={14} />
            Previous
          </button>
          <button
            type="button"
            disabled={disabled || currentPage >= resolvedTotalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
          >
            Next
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
