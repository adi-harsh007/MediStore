import React, { useState } from "react";
import {
  FirstAidKit,
  Heart,
  ShoppingCart,
  SignOut,
  SignIn,
  List,
  X,
  User as UserIcon,
} from "@phosphor-icons/react";

/**
 * Sticky clinical navigation bar with semantic controls and responsive mobile drawer.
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
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: "Home", target: "home" },
    { label: "Medicines", target: "listing", resetCategory: true },
  ];
  if (user) {
    navItems.push({ label: "Wishlist", target: "wishlist" });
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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => navigate("home", true)}
          className="flex items-center gap-2.5 text-left rounded-lg focus-visible:outline-2 focus-visible:outline-sky-700"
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
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = page === item.target;
            return (
              <button
                key={item.target}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => navigate(item.target, item.resetCategory)}
                className={[
                  "px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors",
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

        {/* Desktop & Mobile Right Actions */}
        <div className="flex items-center gap-2">
          {user && (
            <button
              type="button"
              onClick={() => navigate("wishlist")}
              aria-label={`Saved wishlist (${wishlistCount} items)`}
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
                className={wishlistCount > 0 ? "text-red-600" : "text-slate-500"}
                aria-hidden="true"
              />
              {wishlistCount > 0 && (
                <span className="font-mono text-xs tabular-nums">{wishlistCount}</span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate("cart")}
            aria-label={`Shopping cart (${cartCount} items)`}
            className="inline-flex items-center gap-2 rounded-lg bg-green-700 hover:bg-green-800 px-3.5 py-2 text-sm font-semibold text-white transition-colors min-h-[40px] shadow-xs"
          >
            <ShoppingCart size={17} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-5 px-1.5 items-center justify-center rounded-full bg-white text-green-800 font-mono text-[11px] font-bold tabular-nums">
              {cartCount}
            </span>
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2 pl-1">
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
                <span className="max-w-[100px] truncate">{user.name?.split(" ")[0]}</span>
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
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors min-h-[40px]"
            >
              <SignIn size={16} weight="bold" aria-hidden="true" />
              Sign In
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            {mobileOpen ? <X size={20} weight="bold" aria-hidden="true" /> : <List size={20} weight="bold" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <nav aria-label="Mobile navigation" className="space-y-1">
            {navItems.map((item) => {
              const isActive = page === item.target;
              return (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => navigate(item.target, item.resetCategory)}
                  className={[
                    "w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                    isActive ? "bg-emerald-50 text-green-800" : "text-slate-700 hover:bg-slate-100",
                  ].join(" ")}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-slate-200 space-y-1.5">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate("profile")}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <UserIcon size={17} aria-hidden="true" />
                  Profile ({user.name})
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  <SignOut size={17} aria-hidden="true" />
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate("auth")}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800"
              >
                <SignIn size={17} aria-hidden="true" />
                Sign In / Create Account
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
