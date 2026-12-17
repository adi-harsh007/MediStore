import React from "react";

const TONES = {
  rx: "bg-red-50 text-red-700 border-red-200",
  otc: "bg-slate-100 text-slate-700 border-slate-200",
  success: "bg-emerald-50 text-green-800 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  info: "bg-sky-50 text-sky-800 border-sky-200",
  purple: "bg-violet-50 text-violet-800 border-violet-200",
  neutral: "bg-slate-100 text-slate-600 border-slate-200",
};

/**
 * Compact semantic status pill for clinical labels, stock, and order states.
 */
export default function Badge({ children, tone = "neutral", dot = false, mono = false, className = "" }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold border rounded-md whitespace-nowrap",
        mono ? "font-mono tracking-tight" : "",
        TONES[tone] || TONES.neutral,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}

