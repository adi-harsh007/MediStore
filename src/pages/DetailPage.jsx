import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  ArrowRight,
  Star,
  Check,
  ShieldCheck,
  WarningCircle,
  Info,
  CircleNotch,
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import StarRating from "../components/StarRating";
import MedicineArt from "../components/MedicineArt";
import PincodeEtaChecker from "../components/PincodeEtaChecker";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";

const BACK_LABELS = {
  home: "Back to Home",
  wishlist: "Back to Wishlist",
  listing: "Back to Medicines",
};

export default function DetailPage({
  product: initialProduct,
  productId,
  backPage = "listing",
  setPage,
  cart,
  onAddToCart,
  user,
  showToast,
  wishlist,
  toggleWishlist,
}) {
  const [product, setProduct] = useState(initialProduct || null);
  const [loading, setLoading] = useState(!initialProduct && Boolean(productId));
  const [loadError, setLoadError] = useState(null);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const starRefs = useRef([]);

  const targetId = initialProduct?.id || productId;

  const fetchProductDetail = () => {
    if (!targetId) return;
    setLoading(true);
    setLoadError(null);
    fetch(`${API}/api/products/${targetId}`)
      .then((res) => {
        if (!res.ok) throw new Error(res.status === 404 ? "Medicine not found" : "Failed to load medicine details");
        return res.json();
      })
      .then((data) => {
        setProduct(data);
        setQty(1);
      })
      .catch((err) => {
        console.error(err);
        if (!initialProduct) setLoadError(err.message || "Unable to load formulation.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (initialProduct) setProduct(initialProduct);
    fetchProductDetail();
  }, [targetId]);

  if (loading && !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center space-y-3">
        <CircleNotch size={34} weight="bold" className="mx-auto animate-spin text-green-700" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">Loading clinical formulation details...</p>
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={<WarningCircle size={30} weight="duotone" className="text-red-600" aria-hidden="true" />}
          title={loadError || "No medicine selected"}
          description="Select a formulation from the catalog to inspect its dosage, composition, and stock."
          actionLabel="Browse Medicines"
          onAction={() => setPage("listing")}
        />
      </div>
    );
  }

  const inCart = cart.find((i) => i.id === product.id);
  const maxStock = typeof product.stock === "number" && product.stock > 0 ? product.stock : Infinity;
  const discount =
    product.originalPrice > product.price
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0;
  const isRx = Boolean(product.prescription || product.prescriptionRequired);
  const isWishlisted = wishlist?.some((w) => w.id === product.id);

  const reviews = product.reviewList || [];
  const totalReviews = reviews.length > 0 ? reviews.length : product.reviews || 0;
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length
      : Number(product.rating || 0);

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    return {
      star,
      count,
      pct: reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0,
    };
  });

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return showToast("Please login to review", "error");
    setSubmitting(true);

    try {
      const res = await fetch(`${API}/api/products/${product.id}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ rating, comment }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit review");

      showToast("Review submitted successfully!", "success");
      setComment("");
      setRating(5);

      const refreshRes = await fetch(`${API}/api/products/${product.id}`);
      if (refreshRes.ok) {
        const updatedProduct = await refreshRes.json();
        setProduct(updatedProduct);
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStarKeyDown = (e, currentStar) => {
    let nextStar = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      nextStar = currentStar >= 5 ? 1 : currentStar + 1;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      nextStar = currentStar <= 1 ? 5 : currentStar - 1;
    }
    if (nextStar !== null) {
      e.preventDefault();
      setRating(nextStar);
      starRefs.current[nextStar - 1]?.focus();
    }
  };

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(months / 12)}y ago`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <div>
        <button
          type="button"
          onClick={() => setPage(backPage)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 py-1"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          {BACK_LABELS[backPage] || BACK_LABELS.listing}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Sticky Clinical Showcase */}
        <div className="lg:col-span-5 lg:sticky lg:top-22 space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs aspect-square">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist?.(product);
              }}
              aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              aria-pressed={Boolean(isWishlisted)}
              className={[
                "absolute top-4 right-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors shadow-xs",
                isWishlisted
                  ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                  : "border-slate-200 bg-white/95 text-slate-600 hover:text-red-600",
              ].join(" ")}
            >
              <Heart size={19} weight={isWishlisted ? "fill" : "regular"} aria-hidden="true" />
            </button>
            <MedicineArt category={product.category} name={product.name} variant="detail" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <ShieldCheck size={16} weight="duotone" className="text-green-700 shrink-0" aria-hidden="true" />
              Licensed Manufacturer Sourcing
            </div>
            <p className="leading-relaxed">
              Dispensed directly from verified {product.manufacturer} stock with tamper-evident packaging.
            </p>
          </div>
        </div>

        {/* Right: Clinical Dossier, ETA & Purchase Controls */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {isRx ? (
              <Badge tone="rx" mono>
                Prescription Required (Rx)
              </Badge>
            ) : (
              <Badge tone="otc" mono>
                Over the Counter (OTC)
              </Badge>
            )}
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
              {product.category}
            </span>
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <StarRating rating={avgRating} size={16} />
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              {avgRating.toFixed(1)}
            </span>
            <span className="text-sm text-slate-600 tabular-nums">
              ({totalReviews.toLocaleString()} review{totalReviews !== 1 ? "s" : ""})
            </span>
            {product.inStock ? (
              <Badge tone="success" dot>
                {product.stock ? `In Stock · ${product.stock} units` : "In Stock"}
              </Badge>
            ) : (
              <Badge tone="neutral">Out of Stock</Badge>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-3 pt-1">
            <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
              ₹{product.price}
            </span>
            {product.originalPrice > product.price && (
              <span className="font-mono text-base text-slate-500 line-through tabular-nums">
                ₹{product.originalPrice}
              </span>
            )}
            {discount > 0 && (
              <Badge tone="success" mono>
                {discount}% OFF
              </Badge>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            {product.description}
          </p>

          {/* Clinical Dossier Specifications */}
          <section aria-label="Clinical dossier" className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-700">
              Clinical Dossier &amp; Batch Verification
            </div>
            <div className="divide-y divide-slate-100">
              {[
                ["Active Salt / Composition", product.composition || product.name],
                ["Recommended Dosage", product.dosage || "As directed by physician"],
                ["Manufacturer", product.manufacturer],
                ["Storage", product.storageInstructions || "Store in a cool, dry place below 25°C."],
                [
                  "Batch & Expiry",
                  product.batchNumber && product.expiryDate
                    ? `${product.batchNumber} · Exp ${product.expiryDate}`
                    : "Assigned upon batch allocation",
                ],
                [
                  "Availability",
                  product.inStock
                    ? `${product.stock ?? "Available"} units ready for dispatch`
                    : "Currently out of stock",
                ],
              ].map(([label, val]) => (
                <div key={label} className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-3 px-4 py-3 text-sm">
                  <span className="font-semibold text-slate-600">{label}</span>
                  <span className="sm:col-span-2 font-medium text-slate-900">{val}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Safety & Contraindications */}
          <div
            className={[
              "rounded-xl border p-4 flex items-start gap-3 text-xs sm:text-sm",
              isRx
                ? "border-amber-200 bg-amber-50/70 text-amber-950"
                : "border-sky-200 bg-sky-50/70 text-sky-950",
            ].join(" ")}
          >
            {isRx ? (
              <WarningCircle size={18} weight="fill" className="text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Info size={18} weight="fill" className="text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1 leading-relaxed">
              <div className="font-bold">Safety &amp; Contraindications</div>
              <p className="text-xs text-slate-700">
                {product.contraindications ||
                  "Use strictly as directed. Consult a licensed clinician if pregnant, nursing, or taking concurrent medications."}
              </p>
              {isRx ? (
                <p className="text-xs font-semibold text-red-700 pt-0.5">
                  Rx = Prescription required at checkout (verified by our pharmacist before dispatch).
                </p>
              ) : (
                <p className="text-xs font-medium text-sky-900 pt-0.5">
                  OTC = Over-the-counter medicine; no prescription required.
                </p>
              )}
            </div>
          </div>

          <PincodeEtaChecker compact />

          {/* Quantity & Purchase Actions */}
          <div className="pt-1 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-slate-700">Quantity</span>
              <div
                role="group"
                aria-label="Quantity"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white"
              >
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="inline-flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded-l-lg"
                >
                  <Minus size={15} weight="bold" aria-hidden="true" />
                </button>
                <span
                  aria-live="polite"
                  className="w-10 text-center font-mono text-sm font-bold text-slate-900 tabular-nums"
                >
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={!product.inStock || qty >= maxStock}
                  onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
                  className="inline-flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded-r-lg"
                >
                  <Plus size={15} weight="bold" aria-hidden="true" />
                </button>
              </div>
              {Number.isFinite(maxStock) && qty >= maxStock && (
                <span className="text-xs font-medium text-amber-800">
                  Max stock ({maxStock}) selected
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                disabled={!product.inStock}
                onClick={() => {
                  if (product.inStock) onAddToCart(product, qty);
                }}
              >
                {inCart ? (
                  <>
                    <Check size={17} weight="bold" aria-hidden="true" />
                    Added to Cart ({inCart.qty})
                  </>
                ) : (
                  <>
                    <ShoppingCart size={17} weight="bold" aria-hidden="true" />
                    Add to Cart
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="flex-1"
                disabled={!product.inStock}
                onClick={() => {
                  if (product.inStock) {
                    onAddToCart(product, qty);
                    setPage("cart");
                  }
                }}
              >
                Buy Now
                <ArrowRight size={17} weight="bold" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section aria-labelledby="reviews-heading" className="border-t border-slate-200 pt-10 max-w-5xl">
        <div className="flex items-center gap-3 mb-6">
          <h2 id="reviews-heading" className="font-heading text-2xl font-bold text-slate-900">
            Customer Reviews
          </h2>
          <Badge tone="info" mono>
            {reviews.length} written review{reviews.length !== 1 ? "s" : ""}
          </Badge>
        </div>

        <div className={`grid grid-cols-1 ${reviews.length > 0 ? "md:grid-cols-12" : ""} gap-6 mb-8`}>
          {reviews.length > 0 && (
            <div className="md:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col items-center">
              <div className="font-heading text-5xl font-extrabold text-slate-900 tabular-nums">
                {avgRating.toFixed(1)}
              </div>
              <div className="mt-2">
                <StarRating rating={avgRating} size={18} />
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                Based on {reviews.length} verified review{reviews.length !== 1 ? "s" : ""}
              </p>

              <div className="w-full mt-5 space-y-2">
                {distribution.map((d) => (
                  <div key={d.star} className="flex items-center gap-2 text-xs">
                    <span className="w-3 text-right font-semibold text-slate-600 tabular-nums">{d.star}</span>
                    <Star size={12} weight="fill" className="text-amber-500 shrink-0" aria-hidden="true" />
                    <div
                      role="progressbar"
                      aria-label={`${d.star} star reviews`}
                      aria-valuenow={d.pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"
                    >
                      <div
                        className={[
                          "h-full rounded-full transition-all duration-300",
                          d.star >= 4 ? "bg-green-600" : d.star === 3 ? "bg-amber-500" : "bg-red-500",
                        ].join(" ")}
                        style={{ width: `${d.pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono text-slate-600 tabular-nums">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={`${reviews.length > 0 ? "md:col-span-8" : ""} rounded-2xl border border-slate-200 bg-white p-6`}>
            {user ? (
              <form onSubmit={submitReview} className="space-y-4">
                <div>
                  <h3 className="font-heading text-base font-bold text-slate-900">Write a Clinical Review</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Reviews are restricted to verified buyers who have ordered this formulation.
                  </p>
                </div>

                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                    Your Rating
                  </span>
                  <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        ref={(el) => {
                          starRefs.current[i - 1] = el;
                        }}
                        type="button"
                        onClick={() => setRating(i)}
                        onKeyDown={(e) => handleStarKeyDown(e, i)}
                        tabIndex={rating === i ? 0 : -1}
                        aria-label={`Rate ${i} out of 5 stars`}
                        aria-checked={rating === i}
                        role="radio"
                        className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md hover:bg-slate-100 transition-colors"
                      >
                        <Star
                          size={22}
                          weight={i <= rating ? "fill" : "regular"}
                          className={i <= rating ? "text-amber-500" : "text-slate-400"}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-green-700">
                      {["", "Poor", "Fair", "Good", "Great", "Excellent"][rating]}
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="review-comment" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Your Review
                  </label>
                  <textarea
                    id="review-comment"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share effectiveness, tolerance, or delivery feedback..."
                    rows={3}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
                  />
                </div>

                <Button type="submit" variant="primary" loading={submitting}>
                  {submitting ? "Submitting..." : "Submit Review"}
                </Button>
              </form>
            ) : (
              <div className="text-center py-6 space-y-3">
                <h3 className="font-heading text-base font-bold text-slate-900">Share Your Experience</h3>
                <p className="text-sm text-slate-600 max-w-sm mx-auto">
                  Sign in to leave a verified review and help other patients.
                </p>
                <Button variant="primary" onClick={() => setPage("auth")}>
                  Sign In to Review
                </Button>
              </div>
            )}
          </div>
        </div>

        {reviews.length > 0 ? (
          <div className="space-y-3">
            {reviews.map((r) => (
              <article key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-green-800 text-sm font-bold shrink-0">
                      {r.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{r.user.name}</span>
                        <Badge tone="success">
                          <ShieldCheck size={12} weight="fill" aria-hidden="true" />
                          Verified Buyer
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{timeAgo(r.createdAt)}</div>
                    </div>
                  </div>
                  <StarRating rating={r.rating} size={14} />
                </div>
                {r.comment && <p className="mt-3 text-sm text-slate-700 leading-relaxed sm:pl-12">{r.comment}</p>}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
            <h3 className="font-heading text-base font-bold text-slate-900">No Written Reviews Yet</h3>
            <p className="mt-1 text-sm text-slate-600">Be the first verified buyer to review this formulation.</p>
          </div>
        )}
      </section>
    </div>
  );
}
