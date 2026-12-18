import React, { useState, useEffect, useRef, useCallback } from "react";
import { CheckCircle, WarningCircle, Info, XCircle, X, CircleNotch, Compass } from "@phosphor-icons/react";
import Admin from "./pages/AdminPage.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import RxHelpModal from "./components/RxHelpModal.jsx";
import EmptyState from "./components/ui/EmptyState.jsx";
import HomePage from "./pages/HomePage.jsx";
import ListingPage from "./pages/ListingPage.jsx";
import DetailPage from "./pages/DetailPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import MyOrdersPage from "./pages/MyOrdersPage.jsx";
import WishlistPage from "./pages/WishlistPage.jsx";
import { API } from "./utils/theme.js";

const VALID_PAGES = new Set([
  "home",
  "listing",
  "detail",
  "cart",
  "checkout",
  "wishlist",
  "auth",
  "profile",
  "my-orders",
  "admin",
]);

const PROTECTED_PAGES = new Set(["profile", "my-orders", "wishlist", "admin"]);

function parseRouteHash(rawHash) {
  const cleaned = (rawHash || "").replace(/^#/, "").trim();
  if (!cleaned) return { page: "home", detailId: null, checkout: false, valid: true };
  if (cleaned.startsWith("detail/")) {
    const id = parseInt(cleaned.slice("detail/".length), 10);
    return Number.isFinite(id)
      ? { page: "detail", detailId: id, checkout: false, valid: true }
      : { page: "not-found", detailId: null, checkout: false, valid: false };
  }
  if (cleaned === "checkout") {
    return { page: "cart", detailId: null, checkout: true, valid: true };
  }
  if (VALID_PAGES.has(cleaned)) {
    return { page: cleaned, detailId: null, checkout: false, valid: true };
  }
  return { page: "not-found", detailId: null, checkout: false, valid: false };
}

function mergeCartItems(primary, secondary) {
  const map = new Map();
  for (const item of [...primary, ...secondary]) {
    if (!item?.id) continue;
    const prev = map.get(item.id);
    const maxStock = typeof item.stock === "number" && item.stock > 0 ? item.stock : Infinity;
    if (prev) {
      map.set(item.id, { ...prev, qty: Math.min(maxStock, prev.qty + (item.qty || 1)) });
    } else {
      map.set(item.id, { ...item, qty: Math.min(maxStock, item.qty || 1) });
    }
  }
  return Array.from(map.values());
}

const TOAST_STYLES = {
  success: {
    container: "bg-emerald-900 text-white border-emerald-700",
    Icon: CheckCircle,
    iconColor: "text-emerald-300",
  },
  error: {
    container: "bg-red-900 text-white border-red-700",
    Icon: XCircle,
    iconColor: "text-red-300",
  },
  warning: {
    container: "bg-amber-900 text-white border-amber-700",
    Icon: WarningCircle,
    iconColor: "text-amber-300",
  },
  info: {
    container: "bg-sky-900 text-white border-sky-700",
    Icon: Info,
    iconColor: "text-sky-300",
  },
};

export default function App() {
  const initialRoute = parseRouteHash(window.location.hash);

  const [page, setPageState] = useState(initialRoute.page);
  const [detailProductId, setDetailProductId] = useState(initialRoute.detailId);
  const [checkoutMode, setCheckoutMode] = useState(initialRoute.checkout);
  const [previousPage, setPreviousPage] = useState("listing");

  const [cart, setCart] = useState(() => {
    try {
      const savedGuest = localStorage.getItem("cart_guest");
      return savedGuest ? JSON.parse(savedGuest) : [];
    } catch {
      return [];
    }
  });

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [listingFilters, setListingFilters] = useState({
    search: "",
    sort: "popular",
    rxFilter: false,
    inStockFilter: false,
    scrollY: 0,
  });

  const [uploadedRx, setUploadedRx] = useState(() => {
    try {
      const raw = localStorage.getItem("rx_draft_guest");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const navSearchRef = useRef(null);
  const listingSearchRef = useRef(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const showToast = useCallback((message, type = "success", action = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, action });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, action ? 5000 : 3500);
  }, []);

  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);
  const [userLoading, setUserLoading] = useState(!!localStorage.getItem("token"));
  const [categoryData, setCategoryData] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  const setPage = useCallback(
    (nextPage, options = {}) => {
      if (nextPage === "detail" && options.product) {
        setSelectedProduct(options.product);
        setDetailProductId(options.product.id);
      }
      if (nextPage !== "detail" && page !== "detail" && ["home", "listing", "wishlist"].includes(page)) {
        setPreviousPage(page);
      }
      if (nextPage === "cart") {
        setCheckoutMode(Boolean(options.checkout));
      } else {
        setCheckoutMode(false);
      }
      setPageState(nextPage);
    },
    [page]
  );

  const openProductDetail = useCallback(
    (product) => {
      if (page === "listing") {
        setListingFilters((prev) => ({ ...prev, scrollY: window.scrollY }));
      }
      if (["home", "listing", "wishlist"].includes(page)) {
        setPreviousPage(page);
      }
      setSelectedProduct(product);
      setDetailProductId(product?.id || null);
      setCheckoutMode(false);
      setPageState("detail");
    },
    [page]
  );

  // Merge guest cart & draft Rx when user logs in, or fall back to guest cart on logout
  useEffect(() => {
    if (user) {
      let userCart = [];
      let guestCart = [];
      try {
        const savedUser = localStorage.getItem(`cart_${user.id}`);
        userCart = savedUser ? JSON.parse(savedUser) : [];
      } catch {}
      try {
        const savedGuest = localStorage.getItem("cart_guest");
        guestCart = savedGuest ? JSON.parse(savedGuest) : [];
      } catch {}

      const merged = mergeCartItems(userCart, guestCart);
      setCart(merged);
      localStorage.setItem(`cart_${user.id}`, JSON.stringify(merged));
      if (guestCart.length > 0) {
        localStorage.removeItem("cart_guest");
      }

      try {
        const userRx = localStorage.getItem(`rx_draft_${user.id}`);
        const guestRx = localStorage.getItem("rx_draft_guest");
        const resolvedRx = userRx ? JSON.parse(userRx) : guestRx ? JSON.parse(guestRx) : null;
        if (resolvedRx) {
          setUploadedRx(resolvedRx);
          localStorage.setItem(`rx_draft_${user.id}`, JSON.stringify(resolvedRx));
        }
        if (guestRx) localStorage.removeItem("rx_draft_guest");
      } catch {}
    } else {
      try {
        const savedGuest = localStorage.getItem("cart_guest");
        setCart(savedGuest ? JSON.parse(savedGuest) : []);
      } catch {
        setCart([]);
      }
    }
  }, [user]);

  useEffect(() => {
    const key = user ? `cart_${user.id}` : "cart_guest";
    localStorage.setItem(key, JSON.stringify(cart));
  }, [cart, user]);

  useEffect(() => {
    const key = user ? `rx_draft_${user.id}` : "rx_draft_guest";
    if (uploadedRx) {
      localStorage.setItem(key, JSON.stringify(uploadedRx));
    } else {
      localStorage.removeItem(key);
    }
  }, [uploadedRx, user]);

  // Sync route state to URL hash (preserving #detail/<id> and #checkout)
  useEffect(() => {
    if (page === "not-found") return;
    const targetHash =
      page === "detail" && (selectedProduct?.id || detailProductId)
        ? `#detail/${selectedProduct?.id || detailProductId}`
        : page === "cart" && checkoutMode
        ? "#checkout"
        : `#${page}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    if (page !== "listing") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [page, selectedProduct, detailProductId, checkoutMode]);

  // Listen to browser back/forward while ignoring in-page DOM fragment hashes (#main-content, #checkout-phone, etc.)
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseRouteHash(window.location.hash);
      if (!parsed.valid) return;
      setPageState(parsed.page);
      setDetailProductId(parsed.detailId);
      setCheckoutMode(parsed.checkout);
      if (parsed.page === "detail" && parsed.detailId && selectedProduct?.id !== parsed.detailId) {
        setSelectedProduct(null);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [selectedProduct]);

  // Global "/" shortcut to focus search
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) {
        return;
      }
      const target = listingSearchRef.current || navSearchRef.current;
      if (target) {
        e.preventDefault();
        target.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const loadCatalog = useCallback(() => {
    setCatalogLoading(true);
    setCatalogError(null);

    Promise.all([
      fetch(`${API}/api/products?page=1&limit=12`).then((res) => {
        if (!res.ok) throw new Error("Failed to load medicines");
        return res.json();
      }),
      fetch(`${API}/api/products/categories`).then((res) => {
        if (!res.ok) throw new Error("Failed to load categories");
        return res.json();
      }),
    ])
      .then(([prodData, catData]) => {
        const formatted = (prodData.products || [])
          .map((p) => ({
            ...p,
            tags: [p.prescriptionRequired ? "Rx Only" : "OTC"],
            prescription: p.prescriptionRequired,
          }))
          .filter((p) => p.isActive !== false);
        setProducts(formatted);
        setCategoryData(catData.categories || []);
      })
      .catch((err) => {
        console.error(err);
        setCatalogError(err.message || "Unable to connect to MediStore dispensary.");
      })
      .finally(() => setCatalogLoading(false));
  }, []);

  const fetchWishlist = useCallback((token) => {
    fetch(`${API}/api/user/wishlist`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Wishlist fetch failed"))))
      .then((data) => {
        if (Array.isArray(data)) {
          setWishlist(data.map((item) => item.product));
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    loadCatalog();

    const token = localStorage.getItem("token");
    if (token) {
      fetch(`${API}/api/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => {
          if (!r.ok) throw new Error("Invalid token");
          return r.json();
        })
        .then((data) => {
          const verifiedUser = {
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone || "",
            address: data.address || "",
            role: data.role,
            isAdmin: data.role === "ADMIN",
          };
          localStorage.setItem("user", JSON.stringify(verifiedUser));
          setUser(verifiedUser);
          setUserLoading(false);
          fetchWishlist(token);
        })
        .catch(() => {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
          setWishlist([]);
          setUserLoading(false);
        });
    } else {
      setUserLoading(false);
    }
  }, [loadCatalog, fetchWishlist]);

  // Guard protected routes cleanly instead of leaving a blank <main>
  useEffect(() => {
    if (userLoading) return;
    if (page === "admin" && (!user || !user.isAdmin)) {
      showToast("Admin authorization required.", "warning");
      setPageState("home");
      return;
    }
    if (PROTECTED_PAGES.has(page) && page !== "admin" && !user) {
      showToast("Please sign in to continue.", "info");
      setPageState("auth");
    }
  }, [page, user, userLoading, showToast]);

  const onAddToCart = (product, qty = 1) => {
    const maxStock = typeof product.stock === "number" && product.stock > 0 ? product.stock : Infinity;
    const existing = cart.find((i) => i.id === product.id);
    const currentQty = existing ? existing.qty : 0;

    if (currentQty >= maxStock) {
      showToast(`Maximum available stock (${maxStock}) already in cart.`, "warning");
      return;
    }

    const nextQty = Math.min(maxStock, currentQty + qty);
    const added = nextQty - currentQty;

    setCart((prev) => {
      const found = prev.find((i) => i.id === product.id);
      if (found) return prev.map((i) => (i.id === product.id ? { ...i, qty: nextQty } : i));
      return [...prev, { ...product, qty: nextQty }];
    });

    if (added < qty) {
      showToast(`Added ${added} unit(s) of ${product.name} (stock limit: ${maxStock}).`, "warning");
    } else {
      showToast(`${product.name}${qty > 1 ? ` (×${qty})` : ""} added to cart`, "success");
    }
  };

  const toggleWishlist = (product) => {
    if (!user) {
      showToast("Please login to save items to your wishlist.", "warning");
      setPage("auth");
      return;
    }
    const token = localStorage.getItem("token");
    const isWishlisted = wishlist.some((p) => p.id === product.id);

    if (isWishlisted) {
      setWishlist((prev) => prev.filter((p) => p.id !== product.id));
      showToast(`${product.name} removed from wishlist`, "info");

      fetch(`${API}/api/user/wishlist/${product.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => fetchWishlist(token));
    } else {
      setWishlist((prev) => [product, ...prev]);
      showToast(`${product.name} added to wishlist`, "success");

      fetch(`${API}/api/user/wishlist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId: product.id }),
      }).catch(() => fetchWishlist(token));
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const showFooter = page !== "admin" && page !== "auth";
  const isWaitingForAuth = userLoading && PROTECTED_PAGES.has(page);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          const mainEl = document.getElementById("main-content");
          mainEl?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-sky-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Navbar
        page={page}
        setPage={setPage}
        cartCount={cartCount}
        user={user}
        setUser={setUser}
        setCart={setCart}
        wishlistCount={wishlist.length}
        setActiveCategory={setSelectedCategory}
        onSelectProduct={openProductDetail}
        onOpenHelp={() => setHelpOpen(true)}
        navSearchRef={navSearchRef}
        onSearchNavigate={(term) => {
          setSelectedCategory("All");
          setListingFilters((prev) => ({ ...prev, search: term, scrollY: 0 }));
          setPage("listing");
        }}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {isWaitingForAuth ? (
          <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-3">
            <CircleNotch size={34} weight="bold" className="mx-auto animate-spin text-green-700" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-600">Verifying your session...</p>
          </div>
        ) : (
          <>
            {page === "home" && (
              <HomePage
                products={products}
                catalogLoading={catalogLoading}
                catalogError={catalogError}
                onRetryCatalog={loadCatalog}
                setPage={setPage}
                setActiveCategory={setSelectedCategory}
                setSelectedProduct={openProductDetail}
                onAddToCart={onAddToCart}
                categoryData={categoryData}
                showToast={showToast}
                wishlist={wishlist}
                toggleWishlist={toggleWishlist}
                uploadedRx={uploadedRx}
                setUploadedRx={setUploadedRx}
                onOpenHelp={() => setHelpOpen(true)}
                onSearchNavigate={(term) => {
                  setSelectedCategory("All");
                  setListingFilters((prev) => ({ ...prev, search: term, scrollY: 0 }));
                  setPage("listing");
                }}
              />
            )}
            {page === "listing" && (
              <ListingPage
                setPage={setPage}
                selectedCat={selectedCategory}
                setSelectedCat={setSelectedCategory}
                filters={listingFilters}
                setFilters={setListingFilters}
                searchInputRef={listingSearchRef}
                setSelectedProduct={openProductDetail}
                onAddToCart={onAddToCart}
                categoryData={categoryData}
                wishlist={wishlist}
                toggleWishlist={toggleWishlist}
              />
            )}
            {page === "detail" && (
              <DetailPage
                product={selectedProduct}
                productId={detailProductId}
                backPage={previousPage}
                setPage={setPage}
                cart={cart}
                onAddToCart={onAddToCart}
                user={user}
                showToast={showToast}
                wishlist={wishlist}
                toggleWishlist={toggleWishlist}
              />
            )}
            {page === "cart" && (
              <CartPage
                cart={cart}
                setCart={setCart}
                setPage={setPage}
                showToast={showToast}
                initialCheckout={checkoutMode}
                onCheckoutChange={(isCheckout) => setCheckoutMode(isCheckout)}
                uploadedRx={uploadedRx}
                setUploadedRx={setUploadedRx}
                onOpenHelp={() => setHelpOpen(true)}
              />
            )}
            {page === "wishlist" && user && (
              <WishlistPage
                wishlist={wishlist}
                setPage={setPage}
                setSelectedProduct={openProductDetail}
                onAddToCart={onAddToCart}
                toggleWishlist={toggleWishlist}
              />
            )}
            {page === "auth" && <AuthPage setPage={setPage} setUser={setUser} />}
            {page === "profile" && user && <ProfilePage setPage={setPage} setUser={setUser} showToast={showToast} />}
            {page === "my-orders" && user && <MyOrdersPage setPage={setPage} onOpenHelp={() => setHelpOpen(true)} />}
            {page === "admin" && user && user.isAdmin && <Admin showToast={showToast} />}
            {page === "not-found" && (
              <div className="mx-auto max-w-xl px-4 py-16">
                <EmptyState
                  icon={<Compass size={30} weight="duotone" className="text-sky-700" aria-hidden="true" />}
                  title="Page not found"
                  description="That dispensary route doesn't exist. Return to the storefront or browse all medicines."
                  actionLabel="Return Home"
                  onAction={() => setPage("home")}
                />
              </div>
            )}
          </>
        )}
      </main>

      {showFooter && (
        <Footer
          setPage={setPage}
          setActiveCategory={setSelectedCategory}
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}

      <RxHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      {toast &&
        (() => {
          const cfg = TOAST_STYLES[toast.type] || TOAST_STYLES.success;
          const Icon = cfg.Icon;
          return (
            <div
              role="status"
              aria-live="polite"
              className={`animate-toast-in fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl max-w-md ${cfg.container}`}
            >
              <Icon size={20} weight="fill" className={`shrink-0 ${cfg.iconColor}`} aria-hidden="true" />
              <span className="flex-1 leading-snug">{toast.message}</span>
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action.onClick?.();
                    setToast(null);
                  }}
                  className="rounded-md bg-white/15 hover:bg-white/25 px-2.5 py-1 text-xs font-bold text-white transition-colors"
                >
                  {toast.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="rounded-md p-1.5 text-white/90 hover:text-white hover:bg-white/15 transition-colors"
              >
                <X size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>
          );
        })()}
    </div>
  );
}
