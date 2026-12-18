import React, { useState, useEffect, useRef, useId } from "react";
import { MagnifyingGlass, X, ArrowRight, CircleNotch } from "@phosphor-icons/react";
import { API } from "../utils/theme";
import Badge from "./ui/Badge";

/**
 * Debounced instant medicine search bar (matches name, salt/composition, manufacturer, category).
 */
export default function SearchBar({
  variant = "hero",
  placeholder = "Search medicine, salt (e.g. Paracetamol), or brand...",
  onSelectProduct,
  onViewAll,
  inputRef,
  className = "",
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const listboxId = useId();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setTotal(0);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`${API}/api/products?search=${encodeURIComponent(trimmed)}&limit=6`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Search failed"))))
        .then((data) => {
          const list = (data.products || []).filter((p) => p.isActive !== false);
          setResults(list);
          setTotal(data.total || list.length);
          setActiveIndex(-1);
          setOpen(true);
        })
        .catch((err) => {
          if (err.name !== "AbortError") console.error(err);
        })
        .finally(() => setLoading(false));
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const submitAll = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    onViewAll?.(trimmed);
  };

  const handleKeyDown = (e) => {
    if (!open && e.key === "ArrowDown" && results.length > 0) {
      setOpen(true);
      setActiveIndex(0);
      return;
    }
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && activeIndex >= 0 && results[activeIndex]) {
        setOpen(false);
        onSelectProduct?.(results[activeIndex]);
      } else {
        submitAll();
      }
    }
  };

  const isHero = variant === "hero";
  const showDropdown = open && query.trim().length >= 2;
  const activeOptionId = activeIndex >= 0 && results[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <MagnifyingGlass
          size={isHero ? 19 : 16}
          weight="bold"
          className="pointer-events-none absolute left-3.5 text-slate-500"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          aria-label="Search medicines by name, salt, or manufacturer (press / to focus)"
          value={query}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={[
            "w-full border border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 transition-colors",
            "focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20",
            isHero ? "rounded-xl pl-10 pr-28 py-3 text-sm shadow-xs" : "rounded-lg pl-9 pr-10 py-2 text-xs sm:text-sm",
          ].join(" ")}
        />

        <div className="absolute right-1.5 flex items-center gap-1">
          {loading && <CircleNotch size={15} className="animate-spin text-green-700" aria-hidden="true" />}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setOpen(false);
              }}
              aria-label="Clear search query"
              className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            >
              <X size={15} weight="bold" aria-hidden="true" />
            </button>
          )}
          {isHero && (
            <button
              type="button"
              onClick={submitAll}
              disabled={!query.trim()}
              className="rounded-lg bg-green-700 hover:bg-green-800 disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-white transition-colors min-h-[34px]"
            >
              Search
            </button>
          )}
        </div>
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {results.length === 0 && !loading ? (
            <div role="status" className="px-4 py-5 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">
                No formulations matched &ldquo;{query.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={submitAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900"
              >
                Browse full catalog
                <ArrowRight size={13} weight="bold" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <>
              <div id={listboxId} role="listbox" className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {results.map((item, idx) => {
                  const isRx = Boolean(item.prescription || item.prescriptionRequired);
                  const isHighlighted = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      id={`${listboxId}-opt-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        setOpen(false);
                        onSelectProduct?.(item);
                      }}
                      className={[
                        "w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors",
                        isHighlighted ? "bg-emerald-50/70" : "hover:bg-slate-50",
                      ].join(" ")}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900">{item.name}</span>
                          <Badge tone={isRx ? "rx" : "otc"} mono>
                            {isRx ? "Rx" : "OTC"}
                          </Badge>
                        </div>
                        <div className="truncate text-xs text-slate-600 mt-0.5">
                          {item.composition ? `${item.composition} · ` : ""}
                          {item.manufacturer}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums shrink-0">
                        ₹{item.price}
                      </span>
                    </button>
                  );
                })}
              </div>

              {total > 0 && (
                <button
                  type="button"
                  onClick={submitAll}
                  className="w-full border-t border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-xs font-semibold text-sky-700 flex items-center justify-between"
                >
                  <span>
                    View all {total} result{total !== 1 ? "s" : ""} for &ldquo;{query.trim()}&rdquo;
                  </span>
                  <ArrowRight size={14} weight="bold" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
