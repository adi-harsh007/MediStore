import React, { useState, useEffect } from "react";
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
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import StarRating from "../components/StarRating";
import MedicineArt from "../components/MedicineArt";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

export default function DetailPage({
  product: initialProduct,
  setPage,
  cart,
  onAddToCart,
  user,
  showToast,
  wishlist,
  toggleWishlist,
}) {
  const [product, setProduct] = useState(initialProduct);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialProduct?.id) {
      fetch(`${API}/api/products/${initialProduct.id}`)
        .then((res) => res.json())
        .then((data) => setProduct(data))
        .catch(console.error);
    }
  }, [initialProduct]);

  const inCart = cart.find((i) => i.id === product?.id);
  if (!product) return null;

  const discount =
    product.originalPrice > product.price
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0;
  const isRx = Boolean(product.prescription || product.prescriptionRequired);
  const isWishlisted = wishlist?.some((w) => w.id === product.id);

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
      const updatedProduct = await refreshRes.json();
      setProduct(updatedProduct);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const reviews = product.reviewList || [];
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 ? reviews.reduce((a, r) => a + r.rating, 0) / totalReviews : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    return {
      star,
      count,
      pct: totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0,
    };
  });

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
      {/* Breadcrumb Back Action */}
      <div>
        <button
          type="button"
          onClick={() => setPage("listing")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          Back to Medicines
        </button>
      </div>

      {/* Product Overview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Clinical Showcase */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs aspect-square">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist?.(product);
            }}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            aria-pressed={Boolean(isWishlisted)}
            className={[
              "absolute top-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors shadow-xs",
              isWishlisted
                ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                : "border-slate-200 bg-white/95 text-slate-600 hover:text-red-600",
            ].join(" ")}
          >
            <Heart size={19} weight={isWishlisted ? "fill" : "regular"} aria-hidden="true" />
          </button>
          <MedicineArt category={product.category} name={product.name} variant="detail" />
        </div>

        {/* Right: Clinical Details & Purchase Box */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {isRx ? (
              <Badge tone="rx" mono>
                PRESCRIPTION REQUIRED (Rx)
              </Badge>
            ) : (
              <Badge tone="otc" mono>
                OVER THE COUNTER (OTC)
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
            <StarRating rating={product.rating || 0} size={16} />
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              {Number(product.rating || 0).toFixed(1)}
            </span>
            <span className="text-sm text-slate-500 tabular-nums">
              ({(product.reviews || 0).toLocaleString()} reviews)
            </span>
            {product.inStock ? (
              <Badge tone="success" dot>
                {product.stock ? `In Stock · ${product.stock} units` : "In Stock"}
              </Badge>
            ) : (
              <Badge tone="neutral">Out of Stock</Badge>
            )}
          </div>

          {/* Price Block */}
          <div className="flex flex-wrap items-baseline gap-3 pt-1">
            <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
              ₹{product.price}
            </span>
            {product.originalPrice > product.price && (
              <span className="font-mono text-base text-slate-400 line-through tabular-nums">
                ₹{product.originalPrice}
              </span>
            )}
            {discount > 0 && (
              <Badge tone="success" mono>
                {discount}% OFF
              </Badge>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{product.description}</p>

          {/* Clinical Spec Table */}
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {[
              ["Dosage", product.dosage || "As directed by physician"],
              ["Manufacturer", product.manufacturer],
              ["Department", product.category],
              [
                "Availability",
                product.inStock
                  ? `${product.stock ?? "Available"} units ready for dispatch`
                  : "Currently out of stock",
              ],
            ].map(([label, val]) => (
              <div key={label} className="grid grid-cols-3 gap-3 px-4 py-3 text-sm">
                <span className="font-semibold text-slate-500">{label}</span>
                <span className="col-span-2 font-medium text-slate-900">{val}</span>
              </div>
            ))}
          </div>

          {/* Quantity & Actions */}
          <div className="pt-2 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-slate-700">Quantity</span>
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="inline-flex h-10 w-10 items-center justify-center text-slate-700 hover:bg-slate-100 rounded-l-lg"
                >
                  <Minus size={15} weight="bold" aria-hidden="true" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => q + 1)}
                  className="inline-flex h-10 w-10 items-center justify-center text-slate-700 hover:bg-slate-100 rounded-r-lg"
                >
                  <Plus size={15} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                disabled={!product.inStock}
                onClick={() => {
                  if (product.inStock) {
                    for (let i = 0; i < qty; i++) onAddToCart(product);
                  }
                }}
              >
                {inCart ? (
                  <>
                    <Check size={17} weight="bold" aria-hidden="true" />
                    Added to Cart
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
                    for (let i = 0; i < qty; i++) onAddToCart(product);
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
            {totalReviews} review{totalReviews !== 1 ? "s" : ""}
          </Badge>
        </div>

        <div className={`grid grid-cols-1 ${totalReviews > 0 ? "md:grid-cols-12" : ""} gap-6 mb-8`}>
          {totalReviews > 0 && (
            <div className="md:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col items-center">
              <div className="font-heading text-5xl font-extrabold text-slate-900 tabular-nums">
                {avgRating.toFixed(1)}
              </div>
              <div className="mt-2">
                <StarRating rating={avgRating} size={18} />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Based on {totalReviews} verified review{totalReviews !== 1 ? "s" : ""}
              </p>

              <div className="w-full mt-5 space-y-2">
                {distribution.map((d) => (
                  <div key={d.star} className="flex items-center gap-2 text-xs">
                    <span className="w-3 text-right font-semibold text-slate-600 tabular-nums">{d.star}</span>
                    <Star size={12} weight="fill" className="text-amber-500 shrink-0" aria-hidden="true" />
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={[
                          "h-full rounded-full transition-all duration-300",
                          d.star >= 4 ? "bg-green-600" : d.star === 3 ? "bg-amber-500" : "bg-red-500",
                        ].join(" ")}
                        style={{ width: `${d.pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono text-slate-500 tabular-nums">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={`${totalReviews > 0 ? "md:col-span-8" : ""} rounded-2xl border border-slate-200 bg-white p-6`}>
            {user ? (
              <form onSubmit={submitReview} className="space-y-4">
                <div>
                  <h3 className="font-heading text-base font-bold text-slate-900">Write a Clinical Review</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Available to verified buyers of this formulation
                  </p>
                </div>

                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                    Your Rating
                  </span>
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setRating(i)}
                        aria-label={`Rate ${i} out of 5 stars`}
                        aria-checked={rating === i}
                        role="radio"
                        className="p-1 rounded-md hover:bg-slate-100 transition-colors"
                      >
                        <Star
                          size={22}
                          weight={i <= rating ? "fill" : "regular"}
                          className={i <= rating ? "text-amber-500" : "text-slate-300"}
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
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

        {totalReviews > 0 ? (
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
                      <div className="text-xs text-slate-500 mt-0.5">{timeAgo(r.createdAt)}</div>
                    </div>
                  </div>
                  <StarRating rating={r.rating} size={14} />
                </div>
                {r.comment && <p className="mt-3 text-sm text-slate-700 leading-relaxed pl-12">{r.comment}</p>}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
            <h3 className="font-heading text-base font-bold text-slate-900">No Reviews Yet</h3>
            <p className="mt-1 text-sm text-slate-500">Be the first verified buyer to review this formulation.</p>
          </div>
        )}
      </section>
    </div>
  );
}
