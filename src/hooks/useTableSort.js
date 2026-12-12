import { useMemo, useState } from "react";

/**
 * Reusable client-side table sorting helper for numeric, date, and string columns.
 */
export default function useTableSort(rows = [], accessors = {}, defaultSort = null) {
  const [sortBy, setSortBy] = useState(defaultSort?.field || "");
  const [sortDir, setSortDir] = useState(defaultSort?.dir || "asc");

  const onSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  };

  const sortedRows = useMemo(() => {
    if (!sortBy || !Array.isArray(rows) || rows.length === 0) return rows;
    const getter = accessors[sortBy];
    if (!getter) return rows;

    const factor = sortDir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = getter(a);
      const vb = getter(b);
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === "number" && typeof vb === "number") {
        return (va - vb) * factor;
      }
      return String(va).localeCompare(String(vb), "en-IN", { numeric: true }) * factor;
    });
  }, [rows, sortBy, sortDir, accessors]);

  return { sortedRows, sortBy, sortDir, onSort };
}
