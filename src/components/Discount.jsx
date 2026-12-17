import React from "react";

export default function Discount({ price, original }) {
  if (!original || original <= price) return null;
  const pct = Math.round((1 - price / original) * 100);
  if (pct <= 0) return null;

  return (
    <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-green-800 tabular-nums">
      {pct}% OFF
    </span>
  );
}
