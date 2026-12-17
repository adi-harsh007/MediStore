import React from "react";

/**
 * Skeleton placeholder matching ProductCard dimensions to avoid layout shift.
 */
export function ProductCardSkeleton() {
  return (
    <div
      className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col animate-pulse"
      aria-hidden="true"
    >
      <div className="h-36 bg-slate-100 border-b border-slate-200" />
      <div className="p-4 space-y-3 flex-1 flex flex-col">
        <div className="h-3 w-20 rounded bg-slate-200" />
        <div className="h-4 w-3/4 rounded bg-slate-200" />
        <div className="h-3 w-1/2 rounded bg-slate-100" />
        <div className="mt-auto pt-3 space-y-2.5">
          <div className="flex justify-between items-center">
            <div className="h-5 w-16 rounded bg-slate-200" />
            <div className="h-4 w-12 rounded bg-slate-100" />
          </div>
          <div className="h-9 w-full rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

