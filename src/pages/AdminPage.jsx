import { useState, useEffect, useCallback, useRef } from "react";
import {
  SquaresFour,
  Pill,
  Package,
  Warehouse,
  MapPin,
  CurrencyInr,
  ShoppingBag,
  Warning,
  CheckCircle,
  Prohibit,
  MagnifyingGlass,
  Plus,
  PencilSimple,
  Trash,
  Eye,
  List,
  X,
  FileText,
  SealCheck,
  XCircle,
  ArrowsOutSimple,
  ArrowSquareOut,
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import MedicineArt from "../components/MedicineArt";
import Modal from "../components/ui/Modal";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import FormField, { inputBaseClass } from "../components/ui/FormField";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getRevenueData(orders) {
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ month: MONTH_NAMES[d.getMonth()], year: d.getFullYear(), m: d.getMonth(), revenue: 0 });
  }
  orders
    .filter((o) => o.status !== "cancelled")
    .forEach((o) => {
      const od = new Date(o.rawDate || o.date);
      if (Number.isNaN(od.getTime())) return;
      const slot = months.find((m) => m.m === od.getMonth() && m.year === od.getFullYear());
      if (slot) slot.revenue += Number(o.total || 0);
    });
  return months;
}

function formatRevenueShort(amount) {
  if (!amount || amount <= 0) return "₹0";
  if (amount < 1000) return `₹${Math.round(amount).toLocaleString("en-IN")}`;
  return `₹${(amount / 1000).toFixed(1)}k`;
}

const CATEGORIES = ["Pain Relief", "Vitamins", "Antibiotics", "Digestive", "Allergy", "Diabetes", "Cholesterol"];
const MANUFACTURERS = [
  "Sun Pharma",
  "HealthKart",
  "Cipla",
  "Dr. Reddy's",
  "Mankind Pharma",
  "USV Pharma",
  "Zydus Cadila",
  "Revital",
  "Pfizer India",
  "Abbott India",
  "Alkem Labs",
  "Carbamide Forte",
];

const STATUS_CONFIG = {
  pending: { label: "Pending", tone: "warning", bar: "bg-amber-500" },
  processing: { label: "Processing", tone: "info", bar: "bg-sky-600" },
  paid: { label: "Paid", tone: "info", bar: "bg-sky-600" },
  shipped: { label: "Shipped", tone: "purple", bar: "bg-violet-600" },
  delivered: { label: "Delivered", tone: "success", bar: "bg-green-700" },
  cancelled: { label: "Cancelled", tone: "rx", bar: "bg-red-600" },
};

const RX_META = {
  NOT_REQUIRED: { label: "OTC", tone: "neutral" },
  PENDING_REVIEW: { label: "Rx Pending", tone: "warning" },
  APPROVED: { label: "Rx Approved", tone: "success" },
  REJECTED: { label: "Rx Rejected", tone: "rx" },
};

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", Icon: SquaresFour },
  { id: "products", label: "Products", Icon: Pill },
  { id: "orders", label: "Orders", Icon: Package },
  { id: "inventory", label: "Inventory", Icon: Warehouse },
  { id: "zones", label: "Delivery Zones", Icon: MapPin },
];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function normalizeProduct(p, soldById = {}, soldByName = {}) {
  const sold = soldById[p.id] ?? soldByName[(p.name || "").toLowerCase()] ?? p.sold ?? 0;
  return {
    ...p,
    prescription: Boolean(p.prescriptionRequired ?? p.prescription),
    prescriptionRequired: Boolean(p.prescriptionRequired ?? p.prescription),
    stock: Number(p.stock ?? 0),
    price: Number(p.price ?? 0),
    originalPrice: Number(p.originalPrice ?? p.price ?? 0),
    description: p.description || "",
    sold,
  };
}

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <Badge tone={cfg.tone} dot>
      {cfg.label}
    </Badge>
  );
}

function KpiCard({ Icon, label, value, sub, tone = "success" }) {
  const iconToneMap = {
    success: "bg-emerald-50 text-green-700 border-emerald-200",
    info: "bg-sky-50 text-sky-700 border-sky-200",
    purple: "bg-violet-50 text-violet-700 border-violet-200",
    danger: "bg-red-50 text-red-700 border-red-200",
  };
  const subToneMap = {
    success: "text-green-700",
    info: "text-sky-700",
    purple: "text-violet-700",
    danger: "text-red-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start gap-4">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
          iconToneMap[tone] || iconToneMap.success
        }`}
      >
        <Icon size={22} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</div>
        <div className="mt-1 font-heading text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
          {value}
        </div>
        {sub && (
          <div className={`mt-1.5 text-xs font-semibold tabular-nums ${subToneMap[tone] || subToneMap.success}`}>
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

function ProductForm({ initial, onSave, onCancel, saving = false }) {
  const [form, setForm] = useState(() => ({
    name: initial?.name || "",
    category: initial?.category || CATEGORIES[0],
    manufacturer: initial?.manufacturer || MANUFACTURERS[0],
    price: initial?.price !== undefined && initial?.price !== null ? String(initial.price) : "",
    originalPrice:
      initial?.originalPrice !== undefined && initial?.originalPrice !== null ? String(initial.originalPrice) : "",
    stock: initial?.stock !== undefined && initial?.stock !== null ? String(initial.stock) : "",
    description: initial?.description || "",
    composition: initial?.composition || "",
    dosage: initial?.dosage || "",
    storageInstructions: initial?.storageInstructions || "Store in a cool, dry place below 25°C.",
    contraindications: initial?.contraindications || "",
    batchNumber: initial?.batchNumber || "",
    expiryDate: initial?.expiryDate || "",
    prescription: Boolean(initial?.prescriptionRequired ?? initial?.prescription),
  }));
  const [errors, setErrors] = useState({});

  const manufacturerOptions = MANUFACTURERS.includes(form.manufacturer)
    ? MANUFACTURERS
    : [form.manufacturer, ...MANUFACTURERS].filter(Boolean);

  const set = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const priceNum = Number(form.price);
    const mrpNum = form.originalPrice === "" ? priceNum : Number(form.originalPrice);
    const stockNum = Number(form.stock);

    if (!form.name.trim()) nextErrors.name = "Medicine name is required.";
    if (!form.manufacturer.trim()) nextErrors.manufacturer = "Manufacturer is required.";
    if (!Number.isFinite(priceNum) || priceNum <= 0) nextErrors.price = "Enter a selling price greater than 0.";
    if (form.originalPrice !== "" && (!Number.isFinite(mrpNum) || mrpNum < priceNum)) {
      nextErrors.originalPrice = "MRP must be greater than or equal to the selling price.";
    }
    if (form.stock === "" || !Number.isInteger(stockNum) || stockNum < 0) {
      nextErrors.stock = "Enter a valid non-negative integer stock count.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      ...form,
      name: form.name.trim(),
      manufacturer: form.manufacturer.trim(),
      price: priceNum,
      originalPrice: mrpNum,
      stock: stockNum,
      description: form.description.trim() || `${form.name.trim()} formulated for clinical care.`,
      dosage: form.dosage.trim() || "As directed by physician",
      composition: form.composition.trim(),
      storageInstructions: form.storageInstructions.trim(),
      contraindications: form.contraindications.trim(),
      batchNumber: form.batchNumber.trim(),
      expiryDate: form.expiryDate.trim(),
      prescription: Boolean(form.prescription),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Section 1: Catalog & Pricing */}
      <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <legend className="px-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
          1. Catalog &amp; Pricing
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="pf-name" label="Product Name" required error={errors.name} className="sm:col-span-2">
            <input
              id="pf-name"
              type="text"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Dolo 650mg Paracetamol"
              aria-invalid={Boolean(errors.name)}
              className={inputBaseClass}
            />
          </FormField>

          <FormField id="pf-category" label="Category" required>
            <select
              id="pf-category"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className={inputBaseClass}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="pf-mfg" label="Manufacturer" required error={errors.manufacturer}>
            <select
              id="pf-mfg"
              value={form.manufacturer}
              onChange={(e) => set("manufacturer", e.target.value)}
              aria-invalid={Boolean(errors.manufacturer)}
              className={inputBaseClass}
            >
              {manufacturerOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField id="pf-price" label="Selling Price (₹)" required error={errors.price}>
            <input
              id="pf-price"
              type="number"
              min="1"
              step="0.01"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              placeholder="e.g. 30"
              aria-invalid={Boolean(errors.price)}
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
          </FormField>

          <FormField
            id="pf-mrp"
            label="MRP (₹)"
            hint="Defaults to selling price if blank"
            error={errors.originalPrice}
          >
            <input
              id="pf-mrp"
              type="number"
              min="1"
              step="0.01"
              value={form.originalPrice}
              onChange={(e) => set("originalPrice", e.target.value)}
              placeholder="e.g. 36"
              aria-invalid={Boolean(errors.originalPrice)}
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
          </FormField>

          <FormField id="pf-stock" label="Stock Units" required error={errors.stock}>
            <input
              id="pf-stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={(e) => set("stock", e.target.value)}
              placeholder="e.g. 120"
              aria-invalid={Boolean(errors.stock)}
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
          </FormField>
        </div>

        <FormField id="pf-desc" label="Clinical Description">
          <textarea
            id="pf-desc"
            rows={2}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Indications, therapeutic usage, and patient guidance..."
            className={`${inputBaseClass} resize-y`}
          />
        </FormField>
      </fieldset>

      {/* Section 2: Clinical Dossier */}
      <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <legend className="px-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
          2. Clinical Dossier
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="pf-comp" label="Active Composition">
            <input
              id="pf-comp"
              type="text"
              value={form.composition}
              onChange={(e) => set("composition", e.target.value)}
              placeholder="e.g. Paracetamol IP (650mg)"
              className={inputBaseClass}
            />
          </FormField>

          <FormField id="pf-dosage" label="Dosage / Pack Size">
            <input
              id="pf-dosage"
              type="text"
              value={form.dosage}
              onChange={(e) => set("dosage", e.target.value)}
              placeholder="e.g. Strip of 15 Tablets"
              className={inputBaseClass}
            />
          </FormField>

          <FormField id="pf-storage" label="Storage Instructions" className="sm:col-span-2">
            <input
              id="pf-storage"
              type="text"
              value={form.storageInstructions}
              onChange={(e) => set("storageInstructions", e.target.value)}
              placeholder="e.g. Store in a cool, dry place below 25°C"
              className={inputBaseClass}
            />
          </FormField>

          <FormField id="pf-contra" label="Contraindications & Warnings" className="sm:col-span-2">
            <textarea
              id="pf-contra"
              rows={2}
              value={form.contraindications}
              onChange={(e) => set("contraindications", e.target.value)}
              placeholder="e.g. Avoid in severe hepatic impairment..."
              className={`${inputBaseClass} resize-y`}
            />
          </FormField>
        </div>
      </fieldset>

      {/* Section 3: Batch & Dispensing */}
      <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <legend className="px-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
          3. Batch &amp; Dispensing
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="pf-batch" label="Batch Number">
            <input
              id="pf-batch"
              type="text"
              value={form.batchNumber}
              onChange={(e) => set("batchNumber", e.target.value)}
              placeholder="e.g. MED-4012A"
              className={`${inputBaseClass} font-mono`}
            />
          </FormField>

          <FormField id="pf-expiry" label="Expiry Date">
            <input
              id="pf-expiry"
              type="text"
              value={form.expiryDate}
              onChange={(e) => set("expiryDate", e.target.value)}
              placeholder="e.g. Oct 2027"
              className={`${inputBaseClass} font-mono`}
            />
          </FormField>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Dispensing Classification
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              { val: false, label: "OTC — Over the Counter" },
              { val: true, label: "Rx — Prescription Required" },
            ].map((opt) => (
              <label
                key={String(opt.val)}
                className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  form.prescription === opt.val
                    ? opt.val
                      ? "border-red-300 bg-red-50 text-red-900"
                      : "border-emerald-300 bg-emerald-50 text-green-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="pf-prescription"
                  checked={form.prescription === opt.val}
                  onChange={() => set("prescription", opt.val)}
                  className="accent-green-700"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={saving}>
          {initial ? "Save Changes" : "Add Medicine"}
        </Button>
      </div>
    </form>
  );
}

function Sidebar({ page, setPage, pendingRxCount, mobileOpen, setMobileOpen, mobileTriggerRef }) {
  const drawerRef = useRef(null);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const rafId = requestAnimationFrame(() => {
      if (drawerRef.current) {
        const firstFocusable = drawerRef.current.querySelector(FOCUSABLE_SELECTOR);
        (firstFocusable || drawerRef.current).focus();
      }
    });

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setMobileOpen(false);
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusable = Array.from(drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      if (mobileTriggerRef?.current && typeof mobileTriggerRef.current.focus === "function") {
        mobileTriggerRef.current.focus();
      }
    };
  }, [mobileOpen, setMobileOpen, mobileTriggerRef]);

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <div className="font-heading text-sm font-extrabold tracking-tight text-slate-900">Admin Console</div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Dispensary Operations</div>
        </div>
        {mobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Admin sections">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = page === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPage(id);
                setMobileOpen(false);
              }}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? "bg-emerald-50 text-green-800 border border-emerald-200"
                  : "text-slate-700 border border-transparent hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  size={18}
                  weight={active ? "duotone" : "regular"}
                  className={active ? "text-green-700" : "text-slate-500"}
                  aria-hidden="true"
                />
                {label}
              </span>
              {id === "orders" && pendingRxCount > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 tabular-nums">
                  {pendingRxCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200 bg-white">
        <div className="sticky top-16 min-h-[calc(100vh-4rem)]">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside ref={drawerRef} tabIndex={-1} className="relative z-10 w-64 max-w-[85vw] bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

function Dashboard({ products, orders }) {
  const revenueData = getRevenueData(orders);
  const nonCancelled = orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = nonCancelled.reduce((s, o) => s + Number(o.total || 0), 0);
  const pendingRxCount = orders.filter((o) => o.rxStatus === "PENDING_REVIEW").length;
  const outOfStock = products.filter((p) => p.stock === 0).length;
  const lowStock = products.filter((p) => p.stock > 0 && p.stock < 30).length;
  const maxRev = Math.max(...revenueData.map((d) => d.revenue), 1);

  const statusCounts = Object.entries(STATUS_CONFIG)
    .map(([key, cfg]) => ({
      key,
      ...cfg,
      count: orders.filter((o) => o.status === key).length,
    }))
    .filter((s) => s.count > 0);

  const topProducts = [...products]
    .sort((a, b) => (b.sold || 0) - (a.sold || 0) || a.stock - b.stock)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
          Dispensary Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time fulfillment, inventory levels, and prescription review throughput.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          Icon={CurrencyInr}
          label="Total Revenue"
          value={`₹${Math.round(totalRevenue).toLocaleString("en-IN")}`}
          sub={`${nonCancelled.length} active orders`}
          tone="success"
        />
        <KpiCard
          Icon={ShoppingBag}
          label="Total Orders"
          value={orders.length}
          sub={`${pendingRxCount} awaiting Rx review`}
          tone={pendingRxCount > 0 ? "danger" : "info"}
        />
        <KpiCard
          Icon={Pill}
          label="Catalog SKUs"
          value={products.length}
          sub={`${products.filter((p) => p.prescription).length} prescription-only`}
          tone="purple"
        />
        <KpiCard
          Icon={Warning}
          label="Stock Alerts"
          value={outOfStock + lowStock}
          sub={`${outOfStock} out of stock, ${lowStock} low`}
          tone={outOfStock > 0 ? "danger" : "info"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">Monthly Revenue</h2>
              <p className="text-xs text-slate-500">Completed and active non-cancelled orders (last 6 months)</p>
            </div>
            <Badge tone="neutral">6M Trend</Badge>
          </div>

          <div className="mt-6 flex h-48 items-end gap-3" role="list" aria-label="Monthly revenue breakdown">
            {revenueData.map((d) => {
              const pct = d.revenue > 0 ? Math.max(8, Math.round((d.revenue / maxRev) * 100)) : 4;
              const formattedExact = `₹${Math.round(d.revenue).toLocaleString("en-IN")}`;
              return (
                <div
                  key={`${d.month}-${d.year}`}
                  role="listitem"
                  tabIndex={0}
                  aria-label={`${d.month} ${d.year}: ${formattedExact}`}
                  className="group relative flex flex-1 flex-col items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                >
                  <span className="text-[11px] font-mono font-semibold text-slate-600 tabular-nums">
                    {formatRevenueShort(d.revenue)}
                  </span>
                  <div className="flex h-32 w-full items-end rounded-lg bg-slate-100 p-1">
                    <div
                      className={`w-full rounded-md transition-all ${
                        d.revenue > 0 ? "bg-green-700 group-hover:bg-green-800 group-focus:bg-green-800" : "bg-slate-200"
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600">{d.month}</span>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute -top-8 z-10 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-mono font-semibold text-white shadow-sm group-hover:block group-focus:block"
                  >
                    {d.month} {d.year}: {formattedExact}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-heading text-base font-bold text-slate-900">Order Fulfillment</h2>
          <p className="text-xs text-slate-500">Distribution across workflow stages</p>

          <div className="mt-5 space-y-3.5">
            {statusCounts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No orders recorded yet.</p>
            ) : (
              statusCounts.map((s) => {
                const pct = orders.length ? Math.round((s.count / orders.length) * 100) : 0;
                return (
                  <div key={s.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{s.label}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {s.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-heading text-base font-bold text-slate-900">Top Dispensed Medicines</h2>
            <p className="text-xs text-slate-500">Calculated directly from recorded order line items</p>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {topProducts.map((p, idx) => (
            <div key={p.id} className="flex items-center justify-between gap-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-5 text-xs font-mono font-bold text-slate-500 tabular-nums">#{idx + 1}</span>
                <MedicineArt category={p.category} name={p.name} variant="thumb" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">{p.name}</div>
                  <div className="text-xs text-slate-500">
                    {p.category} · {p.manufacturer}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">₹{p.price}</span>
                <Badge tone={p.sold > 0 ? "success" : "neutral"} mono>
                  {p.sold > 0 ? `${p.sold.toLocaleString("en-IN")} dispensed` : `${p.stock} in stock`}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Products({ products, setProducts, showToast }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [saving, setSaving] = useState(false);

  const filtered = products.filter((p) => {
    const matchCat = catFilter === "All" || p.category === catFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.manufacturer.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const handleAdd = async (form) => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          manufacturer: form.manufacturer,
          price: form.price,
          originalPrice: form.originalPrice || form.price,
          stock: form.stock,
          inStock: form.stock > 0,
          description: form.description,
          dosage: form.dosage,
          composition: form.composition,
          storageInstructions: form.storageInstructions,
          contraindications: form.contraindications,
          batchNumber: form.batchNumber,
          expiryDate: form.expiryDate,
          prescriptionRequired: Boolean(form.prescription),
          icon: "Rx",
          color: "#DCFCE7",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not add medicine", "error");
        return;
      }
      const created = normalizeProduct(data.product || data);
      setProducts((prev) => [created, ...prev]);
      setShowAdd(false);
      showToast?.(`${created.name} added to catalog`, "success");
    } catch {
      showToast?.("Network error while adding medicine", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (form) => {
    if (!editProduct) return;
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/products/${editProduct.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          manufacturer: form.manufacturer,
          price: form.price,
          originalPrice: form.originalPrice || form.price,
          stock: form.stock,
          inStock: form.stock > 0,
          description: form.description,
          dosage: form.dosage,
          composition: form.composition,
          storageInstructions: form.storageInstructions,
          contraindications: form.contraindications,
          batchNumber: form.batchNumber,
          expiryDate: form.expiryDate,
          prescriptionRequired: Boolean(form.prescription),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not update medicine", "error");
        return;
      }
      const updated = normalizeProduct({ ...editProduct, ...(data.product || data) });
      setProducts((prev) => prev.map((p) => (p.id === editProduct.id ? updated : p)));
      setEditProduct(null);
      showToast?.(`${updated.name} updated`, "success");
    } catch {
      showToast?.("Network error while updating medicine", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/products/${deleteConfirm.id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not delete medicine", "error");
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== deleteConfirm.id));
      showToast?.(`${deleteConfirm.name} removed from catalog`, "info");
      setDeleteConfirm(null);
    } catch {
      showToast?.("Network error while deleting medicine", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Medicine Catalog ({products.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600">Manage SKUs, pricing, clinical dossiers, and Rx flags.</p>
        </div>
        <Button variant="primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} weight="bold" aria-hidden="true" />
          Add Medicine
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicines by name, manufacturer, or category..."
            aria-label="Search medicines"
            className={`${inputBaseClass} pl-10`}
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          aria-label="Filter by category"
          className={`${inputBaseClass} sm:w-52`}
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Medicine</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price / MRP</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Dispensing</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                    No medicines match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <MedicineArt category={p.category} name={p.name} variant="thumb" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="text-xs text-slate-500">{p.manufacturer}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{p.category}</td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">
                      <span className="font-bold text-slate-900">₹{p.price}</span>
                      {p.originalPrice > p.price && (
                        <span className="ml-1.5 text-xs text-slate-500 line-through">₹{p.originalPrice}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={p.stock === 0 ? "rx" : p.stock < 30 ? "warning" : "success"} mono>
                        {p.stock} units
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={p.prescription ? "rx" : "otc"}>{p.prescription ? "Rx" : "OTC"}</Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <PencilSimple size={16} weight="bold" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(p)}
                          aria-label={`Delete ${p.name}`}
                          className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Trash size={16} weight="bold" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showAdd} onClose={() => !saving && setShowAdd(false)} title="Add New Medicine" maxWidth="max-w-2xl">
        <ProductForm onSave={handleAdd} onCancel={() => setShowAdd(false)} saving={saving} />
      </Modal>

      <Modal
        open={Boolean(editProduct)}
        onClose={() => !saving && setEditProduct(null)}
        title={`Edit ${editProduct?.name || "Medicine"}`}
        maxWidth="max-w-2xl"
      >
        {editProduct && (
          <ProductForm
            initial={editProduct}
            onSave={handleEdit}
            onCancel={() => setEditProduct(null)}
            saving={saving}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(deleteConfirm)}
        onClose={() => !saving && setDeleteConfirm(null)}
        title="Remove Medicine?"
        subtitle="This removes the product from active dispensary listings."
        maxWidth="max-w-md"
      >
        {deleteConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Confirm removing <strong className="text-slate-900">{deleteConfirm.name}</strong> from the catalog.
            </p>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setDeleteConfirm(null)} disabled={saving}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDelete} loading={saving}>
                Remove Medicine
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Orders({ orders, setOrders, showToast }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [rxFilter, setRxFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [viewOrder, setViewOrder] = useState(null);
  const [rxNote, setRxNote] = useState("");
  const [rxNoteError, setRxNoteError] = useState("");
  const [rxZoomed, setRxZoomed] = useState(false);
  const [rxImageBroken, setRxImageBroken] = useState(false);
  const [confirmCancelOrder, setConfirmCancelOrder] = useState(false);
  const [saving, setSaving] = useState(false);

  const openOrderModal = (order) => {
    setViewOrder(order);
    setRxNote(order.rxReviewNote || "");
    setRxNoteError("");
    setRxZoomed(false);
    setRxImageBroken(false);
    setConfirmCancelOrder(false);
  };

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    const matchRx = rxFilter === "all" || o.rxStatus === rxFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (o.id || "").toLowerCase().includes(q) ||
      (o.customer || "").toLowerCase().includes(q) ||
      (o.email || "").toLowerCase().includes(q) ||
      (o.deliveryPincode || "").toLowerCase().includes(q);
    return matchStatus && matchRx && matchSearch;
  });

  const updateOrder = async (orderId, payload, successMessage) => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/orders/${orderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not update order", "error");
        return false;
      }

      const nextStatus = payload.status ? payload.status.toLowerCase() : undefined;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                ...(nextStatus ? { status: nextStatus } : {}),
                ...(payload.rxStatus ? { rxStatus: payload.rxStatus } : {}),
                ...(payload.rxReviewNote !== undefined ? { rxReviewNote: payload.rxReviewNote } : {}),
              }
            : o
        )
      );
      setViewOrder((prev) =>
        prev && prev.id === orderId
          ? {
              ...prev,
              ...(nextStatus ? { status: nextStatus } : {}),
              ...(payload.rxStatus ? { rxStatus: payload.rxStatus } : {}),
              ...(payload.rxReviewNote !== undefined ? { rxReviewNote: payload.rxReviewNote } : {}),
            }
          : prev
      );
      setConfirmCancelOrder(false);
      showToast?.(successMessage, "success");
      return true;
    } catch {
      showToast?.("Network error while updating order", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleRxDecision = async (nextRxStatus) => {
    if (!viewOrder) return;
    const trimmed = rxNote.trim();
    if (nextRxStatus === "REJECTED" && !trimmed) {
      setRxNoteError("Enter a clear reason explaining why the patient must re-upload a prescription.");
      return;
    }
    setRxNoteError("");
    await updateOrder(
      viewOrder.id,
      { rxStatus: nextRxStatus, rxReviewNote: trimmed },
      nextRxStatus === "APPROVED" ? "Prescription approved — dispatch unlocked" : "Prescription rejected & patient notified"
    );
  };

  const rxPendingCount = orders.filter((o) => o.rxStatus === "PENDING_REVIEW").length;
  const rxBlocked = viewOrder && (viewOrder.rxStatus === "PENDING_REVIEW" || viewOrder.rxStatus === "REJECTED");
  const isPdfRx = Boolean(viewOrder?.prescriptionUrl && /\.pdf(\?|#|$)/i.test(viewOrder.prescriptionUrl));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Orders &amp; Rx Verification ({orders.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify patient prescriptions inline before authorizing dispatch.
          </p>
        </div>
        {rxPendingCount > 0 && (
          <Badge tone="warning" dot>
            {rxPendingCount} Rx awaiting pharmacist review
          </Badge>
        )}
      </div>

      {/* Split Filter Bar: Search + Order Status select + Rx Status pills */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order ID, patient name, email, or PIN..."
              aria-label="Search orders"
              className={`${inputBaseClass} pl-10`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by order status"
            className={`${inputBaseClass} sm:w-52`}
          >
            <option value="all">All Order Statuses</option>
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by prescription status">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">Rx Review:</span>
          {[
            { id: "all", label: "All" },
            { id: "PENDING_REVIEW", label: "Rx Pending" },
            { id: "APPROVED", label: "Rx Approved" },
            { id: "REJECTED", label: "Rx Rejected" },
            { id: "NOT_REQUIRED", label: "OTC" },
          ].map((pill) => {
            const active = rxFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setRxFilter(pill.id)}
                className={`min-h-[44px] sm:min-h-[34px] rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Order ID</th>
                <th className="px-4 py-3.5">Patient</th>
                <th className="px-4 py-3.5">PIN / ETA</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Rx Status</th>
                <th className="px-4 py-3.5">Fulfillment</th>
                <th className="px-4 py-3.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                    No orders match your selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => {
                  const rxCfg = RX_META[o.rxStatus] || RX_META.NOT_REQUIRED;
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {String(o.id).slice(0, 10)}
                        </div>
                        <div className="text-xs text-slate-500">{o.date}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{o.customer}</div>
                        {o.email && <div className="text-xs text-slate-500">{o.email}</div>}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-semibold text-slate-800">
                          {o.deliveryPincode || "—"}
                        </div>
                        {o.deliveryEta && <div className="text-xs text-slate-500">{o.deliveryEta}</div>}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900 tabular-nums">
                        ₹{Number(o.total || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={rxCfg.tone}>{rxCfg.label}</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openOrderModal(o)}
                          aria-label={`Inspect order ${o.id}`}
                        >
                          <Eye size={15} weight="bold" aria-hidden="true" />
                          Review
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(viewOrder)}
        onClose={() => !saving && setViewOrder(null)}
        title={`Order #${viewOrder?.id ? String(viewOrder.id).slice(0, 10) : ""}`}
        subtitle={viewOrder ? `${viewOrder.customer} · ${viewOrder.date}` : undefined}
        maxWidth="max-w-2xl"
      >
        {viewOrder && (
          <div className="space-y-5">
            {/* Summary strip */}
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
              <div>
                <div className="font-semibold uppercase tracking-wider text-slate-500">Patient</div>
                <div className="mt-0.5 font-bold text-slate-900 truncate">{viewOrder.customer}</div>
              </div>
              <div>
                <div className="font-semibold uppercase tracking-wider text-slate-500">Delivery PIN</div>
                <div className="mt-0.5 font-mono font-bold text-slate-900">{viewOrder.deliveryPincode || "—"}</div>
              </div>
              <div>
                <div className="font-semibold uppercase tracking-wider text-slate-500">Order Total</div>
                <div className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                  ₹{Number(viewOrder.total || 0).toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="font-semibold uppercase tracking-wider text-slate-500">Rx Status</div>
                <div className="mt-1">
                  <Badge tone={(RX_META[viewOrder.rxStatus] || RX_META.NOT_REQUIRED).tone}>
                    {(RX_META[viewOrder.rxStatus] || RX_META.NOT_REQUIRED).label}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                Dispensed Items ({viewOrder.items.length})
              </div>
              <div className="divide-y divide-slate-100">
                {viewOrder.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 text-sm">
                    <span className="font-medium text-slate-800">
                      {item.name}{" "}
                      <span className="font-mono text-xs text-slate-500">× {item.qty}</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      ₹{(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Inline Pharmacist Rx Verification */}
            {viewOrder.rxStatus !== "NOT_REQUIRED" && (
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText size={18} weight="duotone" className="text-sky-700" aria-hidden="true" />
                    <span className="text-sm font-bold text-slate-900">Pharmacist Prescription Review</span>
                  </div>
                  <Badge tone={(RX_META[viewOrder.rxStatus] || RX_META.PENDING_REVIEW).tone}>
                    {(RX_META[viewOrder.rxStatus] || RX_META.PENDING_REVIEW).label}
                  </Badge>
                </div>

                {viewOrder.prescriptionUrl ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">Uploaded Prescription Document</span>
                      <div className="flex items-center gap-2">
                        {!isPdfRx && !rxImageBroken && (
                          <button
                            type="button"
                            onClick={() => setRxZoomed((z) => !z)}
                            className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <ArrowsOutSimple size={14} aria-hidden="true" />
                            {rxZoomed ? "Fit View" : "Zoom Image"}
                          </button>
                        )}
                        <a
                          href={viewOrder.prescriptionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                        >
                          <ArrowSquareOut size={14} aria-hidden="true" />
                          Open Original
                        </a>
                      </div>
                    </div>

                    {isPdfRx ? (
                      <iframe
                        src={viewOrder.prescriptionUrl}
                        title={`Prescription document for order ${viewOrder.id}`}
                        className="h-72 w-full rounded-lg border border-slate-200 bg-slate-50"
                      />
                    ) : rxImageBroken ? (
                      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-xs text-slate-600">
                        Inline preview unavailable for this file format. Use <strong>Open Original</strong> above to view.
                      </div>
                    ) : (
                      <div className="overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <img
                          src={viewOrder.prescriptionUrl}
                          alt={`Patient prescription for order ${String(viewOrder.id).slice(0, 8)}`}
                          onError={() => setRxImageBroken(true)}
                          className={`mx-auto rounded object-contain transition-all ${
                            rxZoomed ? "max-h-[36rem] w-auto cursor-zoom-out" : "max-h-64 w-auto cursor-zoom-in"
                          }`}
                          onClick={() => setRxZoomed((z) => !z)}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                    No prescription file URL is attached to this order yet.
                  </div>
                )}

                <FormField
                  id="rx-review-note"
                  label="Pharmacist Verification Note"
                  hint="Required if rejecting so the patient knows what to re-upload"
                  error={rxNoteError}
                >
                  <textarea
                    id="rx-review-note"
                    rows={2}
                    value={rxNote}
                    onChange={(e) => {
                      setRxNote(e.target.value);
                      if (rxNoteError) setRxNoteError("");
                    }}
                    placeholder="e.g. Stamp and doctor signature verified, or Please upload full uncropped Rx showing date."
                    aria-invalid={Boolean(rxNoteError)}
                    className={`${inputBaseClass} resize-y`}
                  />
                </FormField>

                <div className="flex flex-wrap gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleRxDecision("APPROVED")}
                    loading={saving}
                  >
                    <SealCheck size={16} weight="bold" aria-hidden="true" />
                    Approve Rx
                  </Button>
                  <Button
                    variant="dangerOutline"
                    size="sm"
                    onClick={() => handleRxDecision("REJECTED")}
                    loading={saving}
                  >
                    <XCircle size={16} weight="bold" aria-hidden="true" />
                    Reject &amp; Request Re-upload
                  </Button>
                </div>
              </div>
            )}

            {/* Fulfillment Status Controls with Rx Safety Gate */}
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Update Fulfillment Status
              </div>

              {rxBlocked && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
                >
                  <Warning size={16} weight="bold" className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>
                    Dispatch safety lock active: Approve the patient&apos;s prescription above before marking this order
                    as <strong>Shipped</strong> or <strong>Delivered</strong>.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                  const isCurrent = viewOrder.status === key;
                  const blockedByRx = rxBlocked && (key === "shipped" || key === "delivered");
                  const isDisabled = saving || blockedByRx || isCurrent;

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        if (key === "cancelled") {
                          setConfirmCancelOrder(true);
                        } else {
                          updateOrder(viewOrder.id, { status: key.toUpperCase() }, `Order marked ${cfg.label}`);
                        }
                      }}
                      title={blockedByRx ? "Approve prescription before shipping or delivering" : undefined}
                      className={`min-h-[44px] sm:min-h-[38px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        isCurrent
                          ? "border-slate-900 bg-slate-900 text-white"
                          : blockedByRx
                          ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                          : key === "cancelled"
                          ? "border-red-200 bg-white text-red-700 hover:bg-red-50"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {cfg.label}
                      {isCurrent && " (Current)"}
                    </button>
                  );
                })}
              </div>

              {confirmCancelOrder && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="text-xs font-semibold text-red-900">
                    Confirm cancelling order #{String(viewOrder.id).slice(0, 10)}? This stops fulfillment.
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setConfirmCancelOrder(false)} disabled={saving}>
                      Keep Order
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={saving}
                      onClick={() => updateOrder(viewOrder.id, { status: "CANCELLED" }, "Order cancelled")}
                    >
                      Confirm Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Inventory({ products, setProducts, showToast }) {
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const q = search.trim().toLowerCase();
  const matching = products.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.manufacturer.toLowerCase().includes(q)
  );

  const outOfStock = matching.filter((p) => p.stock === 0);
  const lowStock = matching.filter((p) => p.stock > 0 && p.stock < 30);
  const healthy = matching.filter((p) => p.stock >= 30);

  const restock = async (product, addQty) => {
    setUpdatingId(product.id);
    const nextStock = product.stock + addQty;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/products/${product.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ stock: nextStock, inStock: nextStock > 0 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not update stock", "error");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock, inStock: nextStock > 0 } : p))
      );
      showToast?.(`Added +${addQty} units to ${product.name}`, "success");
    } catch {
      showToast?.("Network error while restocking", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">Inventory Control</h1>
          <p className="mt-1 text-sm text-slate-600">
            Immediate restock alerts separated cleanly from healthy SKU inventory.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter SKUs..."
            aria-label="Filter inventory SKUs"
            className={`${inputBaseClass} pl-10`}
          />
        </div>
      </div>

      {/* Out of Stock */}
      <div className="rounded-2xl border border-red-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Prohibit size={18} weight="bold" className="text-red-700" aria-hidden="true" />
            <h2 className="font-heading text-base font-bold text-slate-900">Out of Stock ({outOfStock.length})</h2>
          </div>
          <Badge tone="rx">Action Needed</Badge>
        </div>
        {outOfStock.length === 0 ? (
          <p className="text-sm text-slate-500">All matching SKUs currently have active stock.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {outOfStock.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <MedicineArt category={p.category} name={p.name} variant="thumb" />
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.category} · 0 units left</div>
                  </div>
                </div>
                <Button variant="primary" size="sm" loading={updatingId === p.id} onClick={() => restock(p, 100)}>
                  +100 Units
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Low Stock */}
      <div className="rounded-2xl border border-amber-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Warning size={18} weight="bold" className="text-amber-700" aria-hidden="true" />
            <h2 className="font-heading text-base font-bold text-slate-900">
              Low Stock (&lt; 30 units · {lowStock.length})
            </h2>
          </div>
          <Badge tone="warning">Replenish Soon</Badge>
        </div>
        {lowStock.length === 0 ? (
          <p className="text-sm text-slate-500">No SKUs are currently below the 30-unit threshold.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {lowStock.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <MedicineArt category={p.category} name={p.name} variant="thumb" />
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{p.name}</div>
                    <div className="text-xs font-mono text-amber-800">{p.stock} units remaining</div>
                  </div>
                </div>
                <Button variant="outline" size="sm" loading={updatingId === p.id} onClick={() => restock(p, 50)}>
                  +50 Units
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Healthy Stock (deduplicated from alert sections above) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} weight="bold" className="text-green-700" aria-hidden="true" />
            <h2 className="font-heading text-base font-bold text-slate-900">
              Healthy Stock (30+ units · {healthy.length})
            </h2>
          </div>
          <Badge tone="success">Optimal</Badge>
        </div>
        {healthy.length === 0 ? (
          <p className="text-sm text-slate-500">No matching SKUs in healthy stock.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {healthy.map((p) => {
              const pct = Math.min(100, Math.round((p.stock / 100) * 100));
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <MedicineArt category={p.category} name={p.name} variant="thumb" />
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-900 text-sm">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.category}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:block w-28">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-green-700" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <Badge tone="success" mono>
                      {p.stock} units
                    </Badge>
                    <Button variant="ghost" size="sm" loading={updatingId === p.id} onClick={() => restock(p, 50)}>
                      +50
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function DeliveryZones({ showToast }) {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [deleteZoneConfirm, setDeleteZoneConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    prefix: "",
    city: "",
    tier: "EXPRESS",
    etaLabel: "2–4 hrs",
    isServiceable: true,
  });
  const [errors, setErrors] = useState({});

  const fetchZones = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/delivery-zones`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoadError(data.error || "Could not load delivery zones");
        return;
      }
      setZones(Array.isArray(data) ? data : data.zones || []);
    } catch {
      setLoadError("Network error while loading delivery zones");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  const openCreate = () => {
    setEditingZone(null);
    setForm({ prefix: "", city: "", tier: "EXPRESS", etaLabel: "2–4 hrs", isServiceable: true });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (z) => {
    setEditingZone(z);
    setForm({
      prefix: z.prefix || "",
      city: z.city || "",
      tier: z.tier || "EXPRESS",
      etaLabel: z.etaLabel || "2–4 hrs",
      isServiceable: z.isServiceable !== false,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const prefixTrimmed = form.prefix.trim();
    if (!/^[1-9]\d{2}(\d{3})?$/.test(prefixTrimmed)) {
      nextErrors.prefix = "Enter a 3-digit prefix (e.g. 560) or 6-digit PIN not starting with 0.";
    }
    if (!form.city.trim()) {
      nextErrors.city = "City / region name is required.";
    }
    if (!form.etaLabel.trim()) {
      nextErrors.etaLabel = "Delivery ETA label is required.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const url = editingZone ? `${API}/api/admin/delivery-zones/${editingZone.id}` : `${API}/api/admin/delivery-zones`;
      const res = await fetch(url, {
        method: editingZone ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prefix: prefixTrimmed,
          city: form.city.trim(),
          tier: form.tier,
          etaLabel: form.etaLabel.trim(),
          isServiceable: Boolean(form.isServiceable),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not save delivery zone", "error");
        return;
      }
      const saved = data.zone || data;
      if (editingZone) {
        setZones((prev) => prev.map((z) => (z.id === editingZone.id ? saved : z)));
        showToast?.(`Zone ${saved.prefix} updated`, "success");
      } else {
        setZones((prev) => [...prev, saved]);
        showToast?.(`Zone ${saved.prefix} (${saved.city}) added`, "success");
      }
      setModalOpen(false);
    } catch {
      showToast?.("Network error while saving delivery zone", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleServiceable = async (zone) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/delivery-zones/${zone.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isServiceable: !zone.isServiceable }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not update serviceability", "error");
        return;
      }
      const saved = data.zone || data;
      setZones((prev) => prev.map((z) => (z.id === zone.id ? saved : z)));
      showToast?.(
        `PIN prefix ${zone.prefix} marked ${saved.isServiceable ? "serviceable" : "paused"}`,
        "info"
      );
    } catch {
      showToast?.("Network error while updating zone", "error");
    }
  };

  const confirmDeleteZone = async () => {
    if (!deleteZoneConfirm) return;
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/admin/delivery-zones/${deleteZoneConfirm.id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || "Could not delete delivery zone", "error");
        return;
      }
      setZones((prev) => prev.filter((z) => z.id !== deleteZoneConfirm.id));
      showToast?.(`Zone ${deleteZoneConfirm.prefix} deleted`, "info");
      setDeleteZoneConfirm(null);
    } catch {
      showToast?.("Network error while deleting delivery zone", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Delivery Serviceability Zones ({zones.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure PIN code prefixes, express/standard dispatch SLAs, and active regions.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus size={16} weight="bold" aria-hidden="true" />
          Add Zone
        </Button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
          Loading delivery zones...
        </div>
      ) : loadError ? (
        <EmptyState
          icon={<MapPin size={28} />}
          title="Could not load delivery zones"
          description={loadError}
          actionLabel="Retry"
          onAction={fetchZones}
        />
      ) : zones.length === 0 ? (
        <EmptyState
          icon={<MapPin size={28} />}
          title="No delivery zones configured"
          description="Add a 3-digit PIN prefix or 6-digit PIN code to enable serviceability checks."
          actionLabel="Add First Zone"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">PIN Prefix</th>
                  <th className="px-4 py-3.5">City / Region</th>
                  <th className="px-4 py-3.5">Tier</th>
                  <th className="px-4 py-3.5">ETA Label</th>
                  <th className="px-4 py-3.5">Serviceability</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {zones.map((z) => (
                  <tr key={z.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900">{z.prefix}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">{z.city}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={z.tier === "EXPRESS" ? "success" : "info"}>{z.tier}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{z.etaLabel}</td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleServiceable(z)}
                        className="min-h-[44px] sm:min-h-[32px] inline-flex items-center"
                        aria-label={`Toggle serviceability for ${z.prefix}`}
                      >
                        <Badge tone={z.isServiceable ? "success" : "rx"} dot>
                          {z.isServiceable ? "Active" : "Paused"}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(z)}
                          aria-label={`Edit zone ${z.prefix}`}
                          className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <PencilSimple size={16} weight="bold" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteZoneConfirm(z)}
                          aria-label={`Delete zone ${z.prefix}`}
                          className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Trash size={16} weight="bold" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingZone ? `Edit Zone ${editingZone.prefix}` : "Add Delivery Zone"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <FormField
            id="dz-prefix"
            label="PIN Prefix or Exact PIN"
            required
            hint="3-digit prefix (e.g. 560) or 6-digit PIN (e.g. 560001)"
            error={errors.prefix}
          >
            <input
              id="dz-prefix"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={form.prefix}
              onChange={(e) => {
                setForm((p) => ({ ...p, prefix: e.target.value.replace(/\D/g, "") }));
                if (errors.prefix) setErrors((p) => ({ ...p, prefix: undefined }));
              }}
              placeholder="e.g. 560"
              aria-invalid={Boolean(errors.prefix)}
              className={`${inputBaseClass} font-mono`}
            />
          </FormField>

          <FormField id="dz-city" label="City / Coverage Area" required error={errors.city}>
            <input
              id="dz-city"
              type="text"
              value={form.city}
              onChange={(e) => {
                setForm((p) => ({ ...p, city: e.target.value }));
                if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
              }}
              placeholder="e.g. Bengaluru Metro"
              aria-invalid={Boolean(errors.city)}
              className={inputBaseClass}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="dz-tier" label="Dispatch Tier" required>
              <select
                id="dz-tier"
                value={form.tier}
                onChange={(e) => setForm((p) => ({ ...p, tier: e.target.value }))}
                className={inputBaseClass}
              >
                <option value="EXPRESS">EXPRESS</option>
                <option value="STANDARD">STANDARD</option>
              </select>
            </FormField>

            <FormField id="dz-eta" label="ETA Label" required error={errors.etaLabel}>
              <input
                id="dz-eta"
                type="text"
                value={form.etaLabel}
                onChange={(e) => {
                  setForm((p) => ({ ...p, etaLabel: e.target.value }));
                  if (errors.etaLabel) setErrors((p) => ({ ...p, etaLabel: undefined }));
                }}
                placeholder="e.g. 2–4 hrs"
                aria-invalid={Boolean(errors.etaLabel)}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={form.isServiceable}
              onChange={(e) => setForm((p) => ({ ...p, isServiceable: e.target.checked }))}
              className="accent-green-700"
            />
            Zone is actively serviceable
          </label>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingZone ? "Save Zone" : "Create Zone"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteZoneConfirm)}
        onClose={() => !saving && setDeleteZoneConfirm(null)}
        title="Delete Delivery Zone?"
        subtitle="Customers in this PIN prefix may no longer pass checkout serviceability checks."
        maxWidth="max-w-md"
      >
        {deleteZoneConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Remove zone <strong className="font-mono text-slate-900">{deleteZoneConfirm.prefix}</strong> (
              {deleteZoneConfirm.city})?
            </p>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setDeleteZoneConfirm(null)} disabled={saving}>
                Cancel
              </Button>
              <Button variant="danger" onClick={confirmDeleteZone} loading={saving}>
                Delete Zone
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function Admin({ showToast }) {
  const [page, setPage] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileTriggerRef = useRef(null);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [pRes, oRes] = await Promise.all([
        fetch(`${API}/api/products?limit=200`, { headers }),
        fetch(`${API}/api/admin/orders`, { headers }),
      ]);

      const [pData, oData] = await Promise.all([
        pRes.json().catch(() => ({})),
        oRes.json().catch(() => ({})),
      ]);

      if (!pRes.ok || !oRes.ok) {
        setLoadError(oData.error || pData.error || "Could not load admin dashboard data.");
        return;
      }

      const rawOrders = Array.isArray(oData) ? oData : oData.orders || [];
      const soldById = {};
      const soldByName = {};

      const formattedOrders = rawOrders.map((o) => {
        const statusLower = (o.status || "PENDING").toLowerCase();
        const items = (o.items || []).map((i) => {
          const qty = Number(i.quantity ?? i.qty ?? 1);
          const pid = i.productId || i.product?.id;
          const pname = i.product?.name || i.name || "Medicine";
          if (statusLower !== "cancelled") {
            if (pid) soldById[pid] = (soldById[pid] || 0) + qty;
            soldByName[pname.toLowerCase()] = (soldByName[pname.toLowerCase()] || 0) + qty;
          }
          return {
            name: pname,
            qty,
            price: Number(i.priceAtTime ?? i.price ?? 0),
          };
        });

        return {
          id: o.id,
          customer: o.user?.name || o.customer || "Patient",
          email: o.user?.email || o.email || "",
          items,
          total: Number(o.totalAmount ?? o.total ?? 0),
          status: statusLower,
          date: o.createdAt
            ? new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
            : o.date || "",
          rawDate: o.createdAt || o.rawDate,
          rxStatus: o.rxStatus || "NOT_REQUIRED",
          prescriptionUrl: o.prescriptionUrl || "",
          rxReviewNote: o.rxReviewNote || "",
          deliveryPincode: o.deliveryPincode || "",
          deliveryEta: o.deliveryEta || "",
          paymentId: o.paymentId || "",
        };
      });

      const rawProducts = Array.isArray(pData) ? pData : pData.products || [];
      const formattedProducts = rawProducts.map((p) => normalizeProduct(p, soldById, soldByName));

      setOrders(formattedOrders);
      setProducts(formattedProducts);
    } catch {
      setLoadError("Network error while loading admin operations data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const pendingRxCount = orders.filter((o) => o.rxStatus === "PENDING_REVIEW").length;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar
        page={page}
        setPage={setPage}
        pendingRxCount={pendingRxCount}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        mobileTriggerRef={mobileTriggerRef}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
          <div className="font-heading text-sm font-extrabold text-slate-900">
            {NAV_ITEMS.find((n) => n.id === page)?.label || "Admin"}
          </div>
          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <List size={15} weight="bold" aria-hidden="true" />
            Admin Menu
          </button>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
              Loading dispensary operations...
            </div>
          ) : loadError && page !== "zones" ? (
            <EmptyState
              icon={<Warning size={28} />}
              title="Unable to load admin operations"
              description={loadError}
              actionLabel="Retry"
              onAction={loadAdminData}
            />
          ) : (
            <>
              {page === "dashboard" && <Dashboard products={products} orders={orders} />}
              {page === "products" && (
                <Products products={products} setProducts={setProducts} showToast={showToast} />
              )}
              {page === "orders" && <Orders orders={orders} setOrders={setOrders} showToast={showToast} />}
              {page === "inventory" && (
                <Inventory products={products} setProducts={setProducts} showToast={showToast} />
              )}
              {page === "zones" && <DeliveryZones showToast={showToast} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
