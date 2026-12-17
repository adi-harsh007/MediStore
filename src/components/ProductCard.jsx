import React from "react";
import { Heart, ShoppingCart } from "@phosphor-icons/react";
import StarRating from "./StarRating";
import Discount from "./Discount";
import MedicineArt from "./MedicineArt";
import Badge from "./ui/Badge";

export default function ProductCard({
  product,
  onClick,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
}) {
  const isRx = Boolean(product.prescription || product.prescriptionRequired);

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-150 hover:border-green-700/40 hover:shadow-md"
    >
      {/* Top Overlay Badges & Wishlist Toggle */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-10 flex items-start justify-between">
        <div>
          {isRx ? (
            <Badge tone="rx" mono className="shadow-2xs">
              Rx Required
            </Badge>
          ) : (
            <Badge tone="otc" mono className="bg-white/95 shadow-2xs">
              OTC
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist?.();
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={Boolean(isWishlisted)}
          className={[
            "pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors shadow-2xs",
            isWishlisted
              ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
              : "border-slate-200 bg-white/95 text-slate-500 hover:text-red-600 hover:border-red-200",
          ].join(" ")}
        >
          <Heart size={15} weight={isWishlisted ? "fill" : "regular"} aria-hidden="true" />
        </button>
      </div>

      {/* Clickable Visual + Details Area */}
      <button
        type="button"
        onClick={onClick}
        className="text-left focus-visible:outline-2 focus-visible:outline-sky-700"
      >
        <MedicineArt category={product.category} name={product.name} variant="card" />
      </button>

      <div className="flex flex-1 flex-col p-4">
        <button
          type="button"
          onClick={onClick}
          className="text-left group/title focus-visible:outline-2 focus-visible:outline-sky-700 rounded-md"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-1">
            {product.category}
          </div>
          <h3 className="font-heading text-[15px] font-bold leading-snug text-slate-900 group-hover/title:text-green-700 transition-colors line-clamp-2">
            {product.name}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 truncate">{product.manufacturer}</p>
        </button>

        <div className="mt-2.5 flex items-center gap-1.5">
          <StarRating rating={product.rating || 0} size={13} />
          <span className="text-xs font-bold text-slate-800 tabular-nums">
            {Number(product.rating || 0).toFixed(1)}
          </span>
          <span className="text-xs text-slate-500 tabular-nums">({product.reviews || 0})</span>
        </div>

        <div className="mt-auto pt-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                ₹{product.price}
              </span>
              {product.originalPrice > product.price && (
                <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                  ₹{product.originalPrice}
                </span>
              )}
            </div>
            <Discount price={product.price} original={product.originalPrice} />
          </div>

          <div className="flex items-center">
            {product.inStock ? (
              <Badge tone="success" dot>
                {product.stock ? `In Stock · ${product.stock}` : "In Stock"}
              </Badge>
            ) : (
              <Badge tone="neutral">Out of Stock</Badge>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={(e) => {
              e.stopPropagation();
              if (product.inStock) onAddToCart(product);
            }}
            className={[
              "w-full inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors min-h-[40px]",
              product.inStock
                ? "bg-green-700 text-white hover:bg-green-800 active:bg-green-900"
                : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed",
            ].join(" ")}
          >
            <ShoppingCart size={16} weight="bold" aria-hidden="true" />
            {product.inStock ? "Add to Cart" : "Unavailable"}
          </button>
        </div>
      </div>
    </article>
  );
}
