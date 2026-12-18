import React, { useState, useEffect, useRef } from "react";
import {
  FirstAidKit,
  Heart,
  ShoppingCart,
  SignOut,
  SignIn,
  List,
  X,
  User as UserIcon,
  Question,
} from "@phosphor-icons/react";
import SearchBar from "./SearchBar";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Sticky clinical navigation bar with single Wishlist trigger, synced search, and accessible mobile drawer.
 */
export default function Navbar({
  page,
  setPage,
  cartCount,
  user,
  setUser,
  setCart,
  wishlistCount,
  setActiveCategory,
  onSelectProduct,
  onSearchNavigate,
  onOpenHelp,
  navSearchRef,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerRef = useRef(null);
  const toggleBtnRef = useRef(null);

  const navItems = [
    { label: "Home", target: "home" },
    { label: "Medicines", target: "listing", resetCategory: true },
  ];
  if (user) {
    navItems.push({ label: "My Orders", target: "my-orders" });
  }
  if (user?.isAdmin) {
    navItems.push({ label: "Admin", target: "admin" });
  }

  const navigate = (target, resetCategory = false) => {
    if (resetCategory && setActiveCategory) setActiveCategory("All");
    setPage(target);
    setMobileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setCart([]);
    setMobileOpen(false);
    setPage("home");
  };

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const rafId = requestAnimationFrame(() => {
      const first = drawerRef.current?.querySelector(FOCUSABLE_SELECTOR);
      first?.focus();
    });

    const handleKey = (e) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [mobileOpen]);

  // Hide navbar search on ListingPage (which already owns the synced formulary search bar), Admin, and Auth
  const showNavSearch = page !== "admin" && page !== "auth" && page !== "listing";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => navigate("home", true)}
          className="flex items-center gap-2.5 text-left rounded-lg shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-700 text-white shadow-xs">
            <FirstAidKit size={20} weight="fill" aria-hidden="true" />
          </span>
          <div>
            <span className="font-heading text-lg font-bold tracking-tight text-slate-900 block leading-none">
              Medi<span className="text-green-700">Store</span>
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Clinical Dispensary
            </span>
          </div>
        </button>

        {/* Desktop Nav Links */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1 shrink-0">
          {navItems.map((item) => {
            const isActive = page === item.target;
            return (
              <button
                key={item.target}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => navigate(item.target, item.resetCategory)}
                className={[
                  "px-3 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-emerald-50 text-green-800 border border-emerald-200"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent",
                ].join(" ")}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Instant Global Search (Desktop) */}
        {showNavSearch && (
          <div className="hidden md:block flex-1 max-w-xs lg:max-w-sm">
            <SearchBar
              variant="navbar"
              inputRef={navSearchRef}
              placeholder="Search medicine, salt, or brand... (/)"
              onSelectProduct={(p) => onSelectProduct?.(p)}
              onViewAll={(term) => onSearchNavigate?.(term)}
            />
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Prescription and delivery guide"
            title="Rx & Delivery Help"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[40px]"
          >
            <Question size={16} weight="bold" className="text-sky-700" aria-hidden="true" />
            <span className="hidden xl:inline">Rx Help</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={() => navigate("wishlist")}
              aria-label={`Saved wishlist (${wishlistCount} items)`}
              aria-current={page === "wishlist" ? "page" : undefined}
              className={[
                "hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors min-h-[40px]",
                page === "wishlist"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              <Heart
                size={17}
                weight={wishlistCount > 0 ? "fill" : "regular"}
                className={wishlistCount > 0 ? "text-red-600" : "text-slate-600"}
                aria-hidden="true"
              />
              <span className="hidden xl:inline">Saved</span>
              {wishlistCount > 0 && (
                <span className="font-mono text-xs tabular-nums">{wishlistCount}</span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate("cart")}
            aria-label={`Shopping cart (${cartCount} items)`}
            className="inline-flex items-center gap-2 rounded-lg bg-green-700 hover:bg-green-800 px-3.5 py-2 text-sm font-semibold text-white transition-colors min-h-[44px] sm:min-h-[40px] shadow-xs"
          >
            <ShoppingCart size={17} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-5 px-1.5 items-center justify-center rounded-full bg-white text-green-800 font-mono text-[11px] font-bold tabular-nums">
              {cartCount}
            </span>
          </button>

          {user ? (
            <div className="hidden lg:flex items-center gap-2 pl-1">
              <button
                type="button"
                onClick={() => navigate("profile")}
                aria-label="Open profile"
                title={user.name}
                className={[
                  "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition-colors min-h-[40px]",
                  page === "profile"
                    ? "border-sky-300 bg-sky-50 text-sky-900"
                    : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50",
                ].join(" ")}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-green-800 text-xs font-bold">
                  {user.name?.charAt(0).toUpperCase() || <UserIcon size={14} aria-hidden="true" />}
                </span>
                <span className="max-w-[90px] truncate">{user.name?.split(" ")[0]}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-slate-600 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors min-h-[40px]"
              >
                <SignOut size={17} weight="regular" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate("auth")}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors min-h-[40px]"
            >
              <SignIn size={16} weight="bold" aria-hidden="true" />
              Sign In
            </button>
          )}

          {/* Mobile / Tablet Menu Toggle */}
          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            {mobileOpen ? <X size={20} weight="bold" aria-hidden="true" /> : <List size={20} weight="bold" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Accessible Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 top-16 z-50 bg-slate-900/40"
          onClick={() => {
            setMobileOpen(false);
            toggleBtnRef.current?.focus();
          }}
        >
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
            className="border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-xl max-h-[calc(100vh-64px)] overflow-y-auto"
          >
            {showNavSearch && (
              <div className="md:hidden">
                <SearchBar
                  variant="navbar"
                  placeholder="Search medicine, salt, or brand..."
                  onSelectProduct={(p) => {
                    setMobileOpen(false);
                    onSelectProduct?.(p);
                  }}
                  onViewAll={(term) => {
                    setMobileOpen(false);
                    onSearchNavigate?.(term);
                  }}
                />
              </div>
            )}

            <nav aria-label="Mobile navigation links" className="space-y-1">
              {navItems.map((item) => {
                const isActive = page === item.target;
                return (
                  <button
                    key={item.target}
                    type="button"
                    onClick={() => navigate(item.target, item.resetCategory)}
                    className={[
                      "w-full text-left px-3.5 py-3 rounded-lg text-sm font-semibold transition-colors min-h-[44px]",
                      isActive ? "bg-emerald-50 text-green-800" : "text-slate-700 hover:bg-slate-100",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                );
              })}

              {user && (
                <button
                  type="button"
                  onClick={() => navigate("wishlist")}
                  className={[
                    "w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-sm font-semibold transition-colors min-h-[44px]",
                    page === "wishlist" ? "bg-red-50 text-red-700" : "text-slate-700 hover:bg-slate-100",
                  ].join(" ")}
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart size={16} weight={wishlistCount > 0 ? "fill" : "regular"} aria-hidden="true" />
                    Saved Wishlist
                  </span>
                  {wishlistCount > 0 && <span className="font-mono text-xs tabular-nums">{wishlistCount}</span>}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenHelp?.();
                }}
                className="w-full flex items-center gap-2 px-3.5 py-3 rounded-lg text-sm font-semibold text-sky-700 hover:bg-sky-50 min-h-[44px]"
              >
                <Question size={17} weight="bold" aria-hidden="true" />
                Prescription &amp; Delivery Guide
              </button>
            </nav>

            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("profile")}
                    className="w-full flex items-center gap-2.5 px-3.5 py-3 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 min-h-[44px]"
                  >
                    <UserIcon size={17} aria-hidden="true" />
                    Profile ({user.name})
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3.5 py-3 rounded-lg text-sm font-semibold text-red-700 hover:bg-red-50 min-h-[44px]"
                  >
                    <SignOut size={17} aria-hidden="true" />
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("auth")}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 min-h-[44px]"
                >
                  <SignIn size={17} aria-hidden="true" />
                  Sign In / Create Account
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
