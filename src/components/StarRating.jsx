import React from "react";
import { Star } from "@phosphor-icons/react";

/**
 * Accessible star rating readout using Phosphor stars.
 */
export default function StarRating({ rating = 0, size = 14 }) {
  const rounded = Math.round(rating);
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rated ${Number(rating || 0).toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          weight={i <= rounded ? "fill" : "regular"}
          className={i <= rounded ? "text-amber-500" : "text-slate-300"}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
