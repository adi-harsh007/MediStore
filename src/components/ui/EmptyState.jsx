import React from "react";
import Button from "./Button";

/**
 * Consistent clinical empty-state container with icon, message, and optional CTA.
 */
export default function EmptyState({ icon, title, description, actionLabel, onAction }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      {icon && (
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          {icon}
        </div>
      )}
      <h3 className="font-heading text-lg font-bold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 mx-auto max-w-md text-sm text-slate-600">{description}</p>}
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

