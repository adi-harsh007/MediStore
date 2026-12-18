import React, { useState, useEffect, useCallback, useRef } from "react";
import { MagnifyingGlass, X, Faders, FunnelSimple, WarningCircle } from "@phosphor-icons/react";
import { API } from "../utils/theme";
import ProductCard from "../components/ProductCard";
import { ProductCardSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";

export default function ListingPage({
  setSelectedProduct,
  onAddToCart,
  categoryData,
  wishlist,
  toggleWishlist,
  selectedCat,
  setSelectedCat,
  filters,
  setFilters,
  searchInputRef,
}) {
  const dynamicCategories = ["All", ...categoryData.map((c) => c.name)];
  const search = filters?.search || "";
  const sort = filters?.sort || "popular";
  const rxFilter = Boolean(filters?.rxFilter);
  const inStockFilter = Boolean(filters?.inStockFilter);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const restoredScrollRef = useRef(false);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 260);
    return () => clearTimeout(handler);
  }, [search]);

  const updateFilter = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const fetchFilteredProducts = useCallback(
    (pageNum = 1, signal) => {
      setLoading(true);
      setFetchError(null);

      const query = new URLSearchParams({
        page: pageNum,
        limit: 12,
        sort,
        ...(debouncedSearch.trim() && { search: debouncedSearch.trim() }),
        ...(selectedCat !== "All" && { category: selectedCat }),
        ...(rxFilter && { rxFilter: "true" }),
        ...(inStockFilter && { inStockFilter: "true" }),
      });

      fetch(`${API}/api/products?${query}`, { signal })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load medicines");
          return res.json();
        })
        .then((data) => {
          const formatted = (data.products || [])
            .map((p) => ({
              ...p,
              tags: [p.prescriptionRequired ? "Rx Only" : "OTC"],
              prescription: p.prescriptionRequired,
            }))
            .filter((p) => p.isActive !== false);

          if (pageNum === 1) {
            setProducts(formatted);
          } else {
            setProducts((prev) => {
              const newProducts = formatted.filter((newP) => !prev.some((p) => p.id === newP.id));
              return [...prev, ...newProducts];
            });
          }
          setTotalCount(data.total || formatted.length);
          setCurrentPage(data.page || 1);
          setTotalPages(data.totalPages || 1);

          if (pageNum === 1 && !restoredScrollRef.current && filters?.scrollY > 0) {
            restoredScrollRef.current = true;
            requestAnimationFrame(() => window.scrollTo({ top: filters.scrollY, behavior: "auto" }));
          }
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          console.error(err);
          setFetchError(err.message || "Unable to fetch medicines.");
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedSearch, selectedCat, rxFilter, inStockFilter, sort, filters?.scrollY]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchFilteredProducts(1, controller.signal);
    return () => controller.abort();
  }, [fetchFilteredProducts]);

  const hasActiveFilters = selectedCat !== "All" || rxFilter || inStockFilter || Boolean(search);

  const clearAllFilters = () => {
    setSelectedCat("All");
    setFilters({ search: "", sort: "popular", rxFilter: false, inStockFilter: false, scrollY: 0 });
  };

  const renderFiltersPanel = () => (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
          Therapeutic Class
        </div>
        <div className="space-y-1" role="radiogroup" aria-label="Therapeutic Class">
          {dynamicCategories.map((cat) => {
            const active = selectedCat === cat;
            return (
              <label
                key={cat}
                className={[
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors min-h-[40px]",
                  active
                    ? "bg-emerald-50 text-green-800 font-semibold"
                    : "text-slate-700 hover:bg-slate-100",
                ].join(" ")}
              >
                <input
                  type="radio"
                  name="therapeutic-category"
                  checked={active}
                  onChange={() => {
                    setSelectedCat(cat);
                    setMobileFiltersOpen(false);
                  }}
                  className="h-4 w-4 accent-green-700"
                />
                <span>{cat}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
          Dispensing Filters
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={rxFilter}
              onChange={(e) => updateFilter({ rxFilter: e.target.checked })}
              className="h-4 w-4 rounded accent-green-700"
            />
            <span>Prescription Only (Rx)</span>
          </label>
          <label className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={inStockFilter}
              onChange={(e) => updateFilter({ inStockFilter: e.target.checked })}
              className="h-4 w-4 rounded accent-green-700"
            />
            <span>In Stock Only</span>
          </label>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="border-t border-slate-200 pt-4">
          <Button variant="outline" size="sm" fullWidth onClick={clearAllFilters}>
            Reset All Filters
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-3xl font-bold text-slate-900">
            {selectedCat === "All" ? "All Medicines" : selectedCat}
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Showing {products.length}
            {totalCount > 0 ? ` of ${totalCount}` : ""} formulations
            {loading ? " · Updating..." : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCat !== "All" && (
            <button
              type="button"
              onClick={() => setSelectedCat("All")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-emerald-100 min-h-[40px]"
            >
              Category: {selectedCat}
              <X size={13} weight="bold" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 min-h-[44px]"
          >
            <Faders size={16} weight="bold" aria-hidden="true" />
            Filters
          </button>
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="lg:hidden mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="font-heading text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <FunnelSimple size={18} aria-hidden="true" />
              Filter Formulations
            </span>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Close filters"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <X size={18} weight="bold" aria-hidden="true" />
            </button>
          </div>
          {renderFiltersPanel()}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 sticky top-22 rounded-2xl border border-slate-200 bg-white p-5">
          {renderFiltersPanel()}
        </aside>

        <div className="flex-1 min-w-0 w-full">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlass
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search medicines by name, salt, or brand (press / to focus)"
                placeholder="Search medicine, active salt, or brand... (/)"
                value={search}
                onChange={(e) => updateFilter({ search: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => updateFilter({ search: "" })}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                >
                  <X size={15} weight="bold" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateFilter({ sort: e.target.value })}
                className="w-full sm:w-auto rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20 min-h-[44px] sm:min-h-[40px]"
              >
                <option value="popular">Sort: Most Popular</option>
                <option value="rating">Sort: Top Rated</option>
                <option value="discount">Sort: Best Discount</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {fetchError ? (
            <EmptyState
              icon={<WarningCircle size={28} weight="duotone" className="text-red-600" aria-hidden="true" />}
              title="Could not load medicines"
              description={fetchError}
              actionLabel="Retry"
              onAction={() => fetchFilteredProducts(1)}
            />
          ) : loading && products.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={<MagnifyingGlass size={26} aria-hidden="true" />}
              title="No matching formulations"
              description="Try adjusting your search keyword or clearing active category and stock filters."
              actionLabel={hasActiveFilters ? "Clear All Filters" : undefined}
              onAction={hasActiveFilters ? clearAllFilters : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  headingLevel="h2"
                  product={p}
                  onClick={() => setSelectedProduct(p)}
                  onAddToCart={onAddToCart}
                  isWishlisted={wishlist?.some((w) => w.id === p.id)}
                  onToggleWishlist={() => toggleWishlist(p)}
                />
              ))}
            </div>
          )}

          {currentPage < totalPages && !fetchError && (
            <div className="mt-8 text-center">
              <Button
                variant="outline"
                size="lg"
                loading={loading}
                onClick={() => fetchFilteredProducts(currentPage + 1)}
              >
                {loading
                  ? "Loading..."
                  : `Load More Formulations (${products.length} / ${totalCount})`}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
