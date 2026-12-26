"use client";

export function Badge({ children }) {
  const text = String(children ?? "");
  const isGreen = [
    "Completed",
    "Passed",
    "Available",
    "Converted",
    "Verified",
    "Paid",
    "Active",
  ].includes(text);
  const isAmber = /Failed|Cancelled|Lost|Breakdown|Due|Inactive/.test(text);

  return (
    <span className={`badge ${isGreen ? "green" : isAmber ? "amber" : ""}`}>
      {children}
    </span>
  );
}
