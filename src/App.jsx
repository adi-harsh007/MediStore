import React, { useState, useEffect } from "react";
import { CheckCircle, WarningCircle, Info, XCircle, X } from "@phosphor-icons/react";
import Admin from "./pages/AdminPage.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import HomePage from "./pages/HomePage.jsx";
import ListingPage from "./pages/ListingPage.jsx";
import DetailPage from "./pages/DetailPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import MyOrdersPage from "./pages/MyOrdersPage.jsx";
import WishlistPage from "./pages/WishlistPage.jsx";
import { API } from "./utils/theme.js";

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
  const [page, setPage] = useState(() => {
    const hash = window.location.hash.replace("#", "");
    return hash || "home";
  });
  const [cart, setCart] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [userLoading, setUserLoading] = useState(!!localStorage.getItem("token"));
  const [categoryData, setCategoryData] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  useEffect(() => {
    if (user) {
      try {
        const saved = localStorage.getItem(`cart_${user.id}`);
        setCart(saved ? JSON.parse(saved) : []);
      } catch {
        setCart([]);
      }
    } else {
      setCart([]);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(`cart_${user.id}`, JSON.stringify(cart));
    }
  }, [cart, user]);

  useEffect(() => {
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [page]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace("#", "") || "home";
      setPage(hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const fetchProducts = (pageNum = 1) => {
    fetch(`${API}/api/products?page=${pageNum}&limit=12`)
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
        setCurrentPage(data.page);
        setTotalPages(data.totalPages);
      })
      .catch(console.error);
  };

  const fetchCategories = () => {
    fetch(`${API}/api/products/categories`)
      .then((res) => res.json())
      .then((data) => setCategoryData(data.categories || []))
      .catch(console.error);
  };

  const fetchWishlist = (token) => {
    fetch(`${API}/api/user/wishlist`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setWishlist(data.map((item) => item.product));
        }
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchProducts(1);
    fetchCategories();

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
  }, []);

  const onAddToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { ...product, qty: 1 }];
    });
    showToast(`${product.name} added to cart`, "success");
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
      }).catch((err) => {
        console.error(err);
        fetchWishlist(token);
      });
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
      }).catch((err) => {
        console.error(err);
        fetchWishlist(token);
      });
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    if (userLoading) return;
    if (page === "admin" && (!user || !user.isAdmin)) {
      setPage("home");
    }
  }, [page, user, userLoading]);

  const showFooter = page !== "admin" && page !== "auth";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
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
      />

      <main id="main-content" className="flex-1">
        {page === "home" && (
          <HomePage
            products={products}
            setPage={setPage}
            setActiveCategory={setSelectedCategory}
            setSelectedProduct={setSelectedProduct}
            onAddToCart={onAddToCart}
            categoryData={categoryData}
            user={user}
            showToast={showToast}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
          />
        )}
        {page === "listing" && (
          <ListingPage
            setPage={setPage}
            selectedCat={selectedCategory}
            setSelectedCat={setSelectedCategory}
            setSelectedProduct={setSelectedProduct}
            onAddToCart={onAddToCart}
            categoryData={categoryData}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
          />
        )}
        {page === "detail" && (
          <DetailPage
            product={selectedProduct}
            setPage={setPage}
            cart={cart}
            onAddToCart={onAddToCart}
            user={user}
            showToast={showToast}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
          />
        )}
        {page === "cart" && <CartPage cart={cart} setCart={setCart} setPage={setPage} showToast={showToast} />}
        {page === "wishlist" && (
          <WishlistPage
            wishlist={wishlist}
            setPage={setPage}
            setSelectedProduct={setSelectedProduct}
            onAddToCart={onAddToCart}
            toggleWishlist={toggleWishlist}
            user={user}
          />
        )}
        {page === "auth" && <AuthPage setPage={setPage} setUser={setUser} />}
        {page === "profile" && user && <ProfilePage setPage={setPage} user={user} setUser={setUser} />}
        {page === "my-orders" && user && <MyOrdersPage setPage={setPage} />}
        {page === "admin" && user && user.isAdmin && <Admin />}
      </main>

      {showFooter && <Footer setPage={setPage} setActiveCategory={setSelectedCategory} />}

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
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>
          );
        })()}
    </div>
  );
}
