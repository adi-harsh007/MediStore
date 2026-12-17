import React, { useState, useEffect } from "react";
import { MagnifyingGlass, X, Faders, FunnelSimple } from "@phosphor-icons/react";
import { API } from "../utils/theme";
import ProductCard from "../components/ProductCard";
import { ProductCardSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";

export default function ListingPage({
  setPage,
  setSelectedProduct,
  onAddToCart,
  categoryData,
  wishlist,
  toggleWishlist,
  selectedCat,
  setSelectedCat,
}) {
  const dynamicCategories = ["All", ...categoryData.map((c) => c.name)];
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("popular");
  const [rxFilter, setRxFilter] = useState(false);
  const [inStockFilter, setInStockFilter] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(handler);
  }, [search]);

  const fetchFilteredProducts = (pageNum = 1) => {
    setLoading(true);
    const query = new URLSearchParams({
      page: pageNum,
      limit: 12,
      sort,
      ...(debouncedSearch && { search: debouncedSearch }),
      ...(selectedCat !== "All" && { category: selectedCat }),
      ...(rxFilter && { rxFilter: "true" }),
      ...(inStockFilter && { inStockFilter: "true" }),
    });

    fetch(`${API}/api/products?${query}`)
      .then((res) => res.json())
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
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchFilteredProducts(1);
  }, [debouncedSearch, selectedCat, rxFilter, inStockFilter, sort]);

  const hasActiveFilters = selectedCat !== "All" || rxFilter || inStockFilter || Boolean(search);

  const clearAllFilters = () => {
    setSelectedCat("All");
    setRxFilter(false);
    setInStockFilter(false);
    setSearch("");
  };

  const renderFiltersPanel = () => (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Therapeutic Class
        </div>
        <div className="space-y-1" role="radiogroup" aria-label="Therapeutic Class">
          {dynamicCategories.map((cat) => {
            const active = selectedCat === cat;
            return (
              <label
                key={cat}
                className={[
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors",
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
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Dispensing Filters
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={rxFilter}
              onChange={(e) => setRxFilter(e.target.checked)}
              className="h-4 w-4 rounded accent-green-700"
            />
            <span>Prescription Only (Rx)</span>
          </label>
          <label className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockFilter}
              onChange={(e) => setInStockFilter(e.target.checked)}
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-green-700 mb-1">
            Dispensary Formulary
          </div>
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-emerald-100"
            >
              Category: {selectedCat}
              <X size={13} weight="bold" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800"
          >
            <Faders size={16} weight="bold" aria-hidden="true" />
            Filters
          </button>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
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
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X size={18} weight="bold" aria-hidden="true" />
            </button>
          </div>
          {renderFiltersPanel()}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sticky Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-22 rounded-2xl border border-slate-200 bg-white p-5">
          {renderFiltersPanel()}
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0 w-full">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlass
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search medicines"
                placeholder="Search medicine name (e.g. Dolo, Metformin)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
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
                onChange={(e) => setSort(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
              >
                <option value="popular">Sort: Most Popular</option>
                <option value="rating">Sort: Top Rated</option>
                <option value="discount">Sort: Best Discount</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {loading && products.length === 0 ? (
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
                  product={p}
                  onClick={() => {
                    setSelectedProduct(p);
                    setPage("detail");
                  }}
                  onAddToCart={onAddToCart}
                  isWishlisted={wishlist?.some((w) => w.id === p.id)}
                  onToggleWishlist={() => toggleWishlist(p)}
                />
              ))}
            </div>
          )}

          {currentPage < totalPages && (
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
