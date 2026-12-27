"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Btn } from "@/components/ui/Button";

export const DataGrid = memo(function DataGrid({
  rows = [],
  cols = {},
  actions = null,
  initial = "",
  size = 10,
}) {
  const [query, setQuery] = useState(initial);
  const [debouncedQuery, setDebouncedQuery] = useState(initial);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(0);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const safeRows = useMemo(() => (Array.isArray(rows) ? rows : []), [rows]);
  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return safeRows;
    return safeRows.filter((x) => JSON.stringify(x).toLowerCase().includes(q));
  }, [safeRows, debouncedQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / size));
  const currentPage = Math.min(page, totalPages - 1);
  const visibleRows = useMemo(
    () => filtered.slice(currentPage * size, (currentPage + 1) * size),
    [filtered, currentPage, size],
  );

  return (
    <div className="panel gridbox">
      <div className="between">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Filter records"
            placeholder="Filter records…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <small>{filtered.length} records</small>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {Object.keys(cols).map((k) => (
                <th key={k}>{k}</th>
              ))}
              {actions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((x, idx) => (
              <tr key={x.id ?? idx}>
                {Object.entries(cols).map(([k, v]) => (
                  <td key={k}>
                    {typeof v === "function" ? v(x) : String(x[v] ?? "—")}
                  </td>
                ))}
                {actions && (
                  <td>
                    <div className="row">{actions(x)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && <p className="empty">No matching records</p>}
      <div className="between">
        <small>
          Page {currentPage + 1} of {totalPages}
        </small>
        <div className="row">
          <Btn
            aria-label="Previous page"
            disabled={currentPage === 0}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft />
          </Btn>
          <Btn
            aria-label="Next page"
            disabled={(currentPage + 1) * size >= filtered.length}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight />
          </Btn>
        </div>
      </div>
    </div>
  );
});
