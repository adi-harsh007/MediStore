import React from "react";
import { FirstAidKit, ShieldCheck, Lock } from "@phosphor-icons/react";

/**
 * Shared storefront footer for customer-facing pages.
 */
export default function Footer({ setPage, setActiveCategory, onOpenHelp }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-green-700 text-white">
              <FirstAidKit size={18} weight="fill" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold text-slate-900">
              Medi<span className="text-green-700">Store</span>
            </span>
            <span className="text-xs text-slate-600">· Licensed Clinical Dispensary</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-green-700" aria-hidden="true" />
              Batch-Verified Formulations
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock size={14} className="text-sky-700" aria-hidden="true" />
              Encrypted Razorpay Checkout
            </span>
          </div>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => {
              setActiveCategory?.("All");
              setPage("home");
            }}
            className="hover:text-green-700 transition-colors py-1"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveCategory?.("All");
              setPage("listing");
            }}
            className="hover:text-green-700 transition-colors py-1"
          >
            Medicines
          </button>
          <button type="button" onClick={() => setPage("cart")} className="hover:text-green-700 transition-colors py-1">
            Cart
          </button>
          <button type="button" onClick={() => setPage("my-orders")} className="hover:text-green-700 transition-colors py-1">
            My Orders
          </button>
          {onOpenHelp && (
            <button type="button" onClick={onOpenHelp} className="hover:text-sky-700 transition-colors py-1">
              Rx &amp; Delivery Guide
            </button>
          )}
        </nav>
      </div>
    </footer>
  );
}
