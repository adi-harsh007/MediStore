import React from "react";
import { CircleNotch } from "@phosphor-icons/react";

const VARIANT_CLASSES = {
  primary:
    "bg-green-700 text-white hover:bg-green-800 active:bg-green-900 border border-transparent shadow-xs",
  secondary:
    "bg-sky-700 text-white hover:bg-sky-800 active:bg-sky-900 border border-transparent shadow-xs",
  outline:
    "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100",
  subtle:
    "bg-emerald-50 text-green-800 border border-emerald-200 hover:bg-emerald-100 active:bg-emerald-200/70",
  ghost:
    "bg-transparent text-slate-700 border border-transparent hover:bg-slate-100 active:bg-slate-200/70",
  danger:
    "bg-red-600 text-white hover:bg-red-700 active:bg-red-800 border border-transparent shadow-xs",
  dangerOutline:
    "bg-white text-red-700 border border-red-200 hover:bg-red-50 active:bg-red-100",
};

const SIZE_CLASSES = {
  sm: "px-3 py-2 text-xs rounded-lg gap-1.5 min-h-[44px] sm:min-h-[36px]",
  md: "px-4 py-2.5 text-sm rounded-lg gap-2 min-h-[44px] sm:min-h-[40px]",
  lg: "px-5 py-3 text-sm rounded-xl gap-2 min-h-[44px]",
};

/**
 * Accessible clinical action button with consistent loading, disabled, and touch-target states.
 */
export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  type = "button",
  className = "",
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        "inline-flex items-center justify-center font-semibold transition-colors duration-150 select-none",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {loading && <CircleNotch size={16} weight="bold" className="animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
