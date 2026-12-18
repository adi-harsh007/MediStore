import React, { useState, useEffect } from "react";
import { MapPin, Truck, WarningCircle, CheckCircle, CircleNotch } from "@phosphor-icons/react";
import { API } from "../utils/theme";
import Badge from "./ui/Badge";

const STORAGE_KEY = "medistore_delivery_eta";

/**
 * Inline 6-digit Indian PIN code delivery serviceability & ETA checker.
 */
export default function PincodeEtaChecker({ onEtaChange, compact = false }) {
  const [pincode, setPincode] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.pincode) {
          setPincode(parsed.pincode);
          setResult(parsed);
          onEtaChange?.(parsed);
        }
      }
    } catch {}
  }, []);

  const checkPincode = async (pinOverride) => {
    const clean = (pinOverride ?? pincode).trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setError("Enter a valid 6-digit PIN code (cannot start with 0).");
      setResult(null);
      onEtaChange?.(null);
      return;
    }

    setError("");
    setChecking(true);
    try {
      const res = await fetch(`${API}/api/products/delivery-eta/${clean}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to verify PIN code");
      setResult(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      onEtaChange?.(data);
    } catch (err) {
      setError(err.message || "Could not check delivery availability.");
      setResult(null);
      onEtaChange?.(null);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className={[
        "rounded-xl border border-slate-200 bg-white",
        compact ? "p-3.5" : "p-4",
      ].join(" ")}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <label
          htmlFor="delivery-pincode-input"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
        >
          <MapPin size={15} weight="duotone" className="text-sky-700" aria-hidden="true" />
          Check Delivery ETA
        </label>
        {result?.serviceable && (
          <Badge tone={result.tier === "EXPRESS" ? "success" : "info"} mono>
            {result.tier === "EXPRESS" ? "EXPRESS" : "STANDARD"}
          </Badge>
        )}
      </div>

      <div className="flex items-stretch gap-2">
        <input
          id="delivery-pincode-input"
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={pincode}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
            setPincode(digits);
            if (error) setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              checkPincode();
            }
          }}
          placeholder="6-digit PIN (e.g. 560001)"
          className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-500 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
        />
        <button
          type="button"
          onClick={() => checkPincode()}
          disabled={checking}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors disabled:opacity-50 shrink-0 min-h-[44px] sm:min-h-[40px]"
        >
          {checking ? (
            <CircleNotch size={14} className="animate-spin text-sky-700" aria-hidden="true" />
          ) : (
            "Check"
          )}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
          <WarningCircle size={14} weight="fill" className="shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {result && !error && (
        <div
          className={[
            "mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs",
            result.serviceable
              ? "border-emerald-200 bg-emerald-50/70 text-green-900"
              : "border-red-200 bg-red-50 text-red-800",
          ].join(" ")}
        >
          {result.serviceable ? (
            <>
              {result.tier === "EXPRESS" ? (
                <Truck size={16} weight="duotone" className="text-green-700 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle size={16} weight="fill" className="text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <div className="font-semibold">
                  {result.etaLabel} · <span className="font-mono">{result.pincode}</span> ({result.city})
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  Free express delivery on orders ₹499+ (₹49 below ₹499).
                </div>
              </div>
            </>
          ) : (
            <>
              <WarningCircle size={16} weight="fill" className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold">{result.etaLabel}</div>
                <div className="text-[11px] mt-0.5">{result.message}</div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
