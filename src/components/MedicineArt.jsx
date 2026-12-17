import React from "react";
import {
  Pill,
  Sun,
  ShieldPlus,
  Drop,
  Heart,
  Syringe,
  FirstAid,
  Stethoscope,
} from "@phosphor-icons/react";
import { CATEGORY_STYLE, DEFAULT_STYLE } from "../utils/theme";

export function CategoryIcon({ category, size = 20, color }) {
  const st = CATEGORY_STYLE[category] || DEFAULT_STYLE;
  const iconColor = color || st.color;

  switch (category) {
    case "Pain Relief":
      return <Pill size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
    case "Vitamins":
      return <Sun size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
    case "Antibiotics":
      return <ShieldPlus size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
    case "Digestive":
      return <Stethoscope size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
    case "Allergy":
      return <Drop size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
    case "Diabetes":
      return <Syringe size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
    case "Cholesterol":
      return <Heart size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
    default:
      return <FirstAid size={size} weight="duotone" color={iconColor} aria-hidden="true" />;
  }
}

export default function MedicineArt({ category, name = "", variant = "card" }) {
  const st = CATEGORY_STYLE[category] || DEFAULT_STYLE;

  if (variant === "thumb") {
    return (
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
        style={{ backgroundColor: st.bg, borderColor: st.border }}
      >
        <CategoryIcon category={category} size={22} color={st.color} />
      </div>
    );
  }

  const isDetail = variant === "detail";
  const iconSize = isDetail ? 56 : 32;
  const lower = (name || "").toLowerCase();
  const formLabel =
    lower.includes("syrup") || lower.includes("liquid") || lower.includes("solution") || lower.includes("suspension")
      ? "ORAL LIQUID"
      : lower.includes("gel") || lower.includes("ointment") || lower.includes("lotion")
      ? "TOPICAL"
      : lower.includes("spray") || lower.includes("drops")
      ? "SPRAY / DROPS"
      : lower.includes("pen") || lower.includes("insulin")
      ? "INJECTABLE"
      : lower.includes("capsule")
      ? "CAPSULE"
      : "CLINICAL FORM";

  return (
    <div
      className={[
        "relative w-full flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-white to-slate-100",
        isDetail ? "h-full min-h-[320px]" : "h-36 border-b border-slate-200",
      ].join(" ")}
    >
      {/* Subtle clinical grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(to right, #E2E8F0 1px, transparent 1px), linear-gradient(to bottom, #E2E8F0 1px, transparent 1px)",
          backgroundSize: isDetail ? "28px 28px" : "20px 20px",
        }}
      />

      {/* Crisp circular clinical emblem */}
      <div
        className={[
          "relative flex items-center justify-center rounded-full border bg-white shadow-xs",
          isDetail ? "h-40 w-40" : "h-20 w-20",
        ].join(" ")}
        style={{
          borderColor: st.border,
          boxShadow: `0 10px 28px ${st.accentRing}`,
        }}
      >
        <div
          className={[
            "flex items-center justify-center rounded-full border",
            isDetail ? "h-28 w-28" : "h-14 w-14",
          ].join(" ")}
          style={{ backgroundColor: st.bg, borderColor: st.border }}
        >
          <CategoryIcon category={category} size={iconSize} color={st.color} />
        </div>
      </div>

      {/* Formulation Tag */}
      <span
        className={[
          "absolute font-mono font-semibold uppercase tracking-wider rounded-md border bg-white/95 text-slate-700",
          isDetail ? "bottom-4 left-4 px-2.5 py-1 text-[11px]" : "bottom-2.5 left-3 px-2 py-0.5 text-[10px]",
        ].join(" ")}
        style={{ borderColor: st.border, color: st.color }}
      >
        {formLabel}
      </span>
    </div>
  );
}
