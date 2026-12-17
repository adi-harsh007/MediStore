# Design System: MediStore

> **Global Source of Truth** — Follow these tokens and rules across all customer storefront and admin console views.

## Design Direction
- **Product Type:** Clinical Pharmacy & Healthcare Dispensary
- **Visual Style:** Flat Design + Accessible & Ethical + Minimalism & Swiss Grid
- **Landing Pattern:** Trust & Authority + Conversion
- **Dashboard Pattern:** Inventory Dashboard (`AdminPage`)
- **Design Dials:** Variance `4/10` (Balanced) · Motion `3/10` (Subtle) · Density `6/10` (Standard storefront / tighter admin tables)

## Color System (Clinical Light Mode)
| Role | Hex | Token / Utility | Contrast Notes |
|---|---|---|---|
| Canvas Background | `#F8FAFC` | `--color-bg` / `bg-slate-50` | Clean clinical backdrop |
| Elevated Surface | `#FFFFFF` | `--color-surface` / `bg-white` | Cards, navbar, modals, tables |
| Soft Mint Accent | `#F0FDF4` | `--color-surface-mint` / `bg-emerald-50/70` | Hero & trust callout tint |
| Muted Surface | `#F1F5F9` | `--color-muted` / `bg-slate-100` | Table headers, disabled inputs |
| Border Hairline | `#E2E8F0` | `--color-border` / `border-slate-200` | Card & divider borders |
| Border Strong | `#CBD5E1` | `--color-border-strong` / `border-slate-300` | Inputs, secondary buttons |
| Primary Brand | `#15803D` | `--color-primary` / `bg-green-700` | Primary CTAs, active tabs (`#FFFFFF` ink ≥ 5.1:1) |
| Primary Hover | `#166534` | `--color-primary-hover` / `hover:bg-green-800` | Pressed/hover primary |
| Primary Soft | `#DCFCE7` | `--color-primary-soft` / `bg-green-100` | Active pills, stock/discount badges |
| Secondary / Trust | `#0369A1` | `--color-secondary` / `text-sky-700` | Links, pharmacist badges, focus rings |
| Secondary Soft | `#E0F2FE` | `--color-secondary-soft` / `bg-sky-100` | Info banners, Rx guidance |
| Text Primary | `#0F172A` | `--color-text` / `text-slate-900` | Headings & primary copy (>15:1) |
| Text Muted | `#475569` | `--color-text-muted` / `text-slate-600` | Subtitles, metadata (>7:1) |
| Text Subtle | `#64748B` | `--color-text-subtle` / `text-slate-500` | Captions, placeholders |
| Danger / Rx | `#DC2626` | `--color-danger` / `text-red-600` | Rx required, errors, destructive (`#FEE2E2` bg) |
| Warning | `#B45309` | `--color-warning` / `text-amber-700` | Pending status, low stock (`#FEF3C7` bg) |

## Typography
- **Heading Font:** `Figtree` (600, 700)
- **Body Font:** `Noto Sans` (400, 500, 600, 700)
- **Clinical Monospace:** `JetBrains Mono` (500, 600, 700) with `tabular-nums` for prices, discounts, stock counts, and order IDs

## Iconography & Accessibility Rules
- **Library:** `@phosphor-icons/react` (1.5px–2px stroke discipline). Never use emojis as UI icons.
- **Icon Semantics:** Use `aria-hidden="true"` when icons accompany visible text; provide `aria-label` on icon-only buttons.
- **Keyboard & Focus:** Visible 2px `#0369A1` focus ring (`:focus-visible`), `scroll-padding-top: 80px`, `Escape` and backdrop dismissal on modals, and semantic `<button>`/`<a>`/`<input>` elements everywhere.
- **Motion:** Subtle 150–220ms transitions; honor `@media (prefers-reduced-motion: reduce)`.

