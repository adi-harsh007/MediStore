import React from "react";
import { Heart } from "@phosphor-icons/react";
import ProductCard from "../components/ProductCard";
import EmptyState from "../components/ui/EmptyState";

export default function WishlistPage({
  wishlist,
  setPage,
  setSelectedProduct,
  onAddToCart,
  toggleWishlist,
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="font-mono text-xs font-bold uppercase tracking-wider text-green-700 mb-1">
          Personal Refills
        </div>
        <h1 className="font-heading text-3xl font-bold text-slate-900">Saved Formulations</h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          {wishlist.length} item{wishlist.length !== 1 ? "s" : ""} in your wishlist
        </p>
      </div>

      {wishlist.length === 0 ? (
        <EmptyState
          icon={<Heart size={28} weight="duotone" className="text-red-500" aria-hidden="true" />}
          title="Your wishlist is empty"
          description="Save regularly needed medicines and clinical essentials for quick refills anytime."
          actionLabel="Browse Medicines"
          onAction={() => setPage("listing")}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {wishlist.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onClick={() => {
                setSelectedProduct(p);
                setPage("detail");
              }}
              onAddToCart={onAddToCart}
              isWishlisted={true}
              onToggleWishlist={() => toggleWishlist(p)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
