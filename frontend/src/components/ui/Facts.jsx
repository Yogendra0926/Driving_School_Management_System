"use client";

export function Facts({ data }) {
  return (
    <div className="facts">
      {Object.entries(data || {}).map(([k, v]) => {
        const displayKey = k
          .replace(/([A-Z])/g, " $1")
          .replace(/^./, (a) => a.toUpperCase())
          .trim();
        return (
          <div key={k}>
            <small>{displayKey}</small>
            {typeof v === "object" && v !== null ? (
              <Facts data={v} />
            ) : (
              <strong>{String(v ?? "—")}</strong>
            )}
          </div>
        );
      })}
    </div>
  );
}
