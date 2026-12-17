import { useState, useEffect } from "react";
import {
  SquaresFour,
  Pill,
  Package,
  Warehouse,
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
  FirstAidKit,
  List,
  X,
  FileText,
  TrendUp,
  TrendDown,
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import MedicineArt from "../components/MedicineArt";
import Modal from "../components/ui/Modal";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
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
      const slot = months.find((m) => m.m === od.getMonth() && m.year === od.getFullYear());
      if (slot) slot.revenue += o.total;
    });
  return months;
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

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", Icon: SquaresFour },
  { id: "products", label: "Products", Icon: Pill },
  { id: "orders", label: "Orders", Icon: Package },
  { id: "inventory", label: "Inventory", Icon: Warehouse },
];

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

function ProductForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(
    initial || {
      name: "",
      category: "Pain Relief",
      price: "",
      stock: "",
      manufacturer: MANUFACTURERS[0],
      prescription: false,
      status: "active",
      icon: "Rx",
      color: "#DCFCE7",
    }
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField id="prod-name" label="Product Name" required>
          <input
            id="prod-name"
            className={inputBaseClass}
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Paracetamol 500mg"
          />
        </FormField>

        <FormField id="prod-cat" label="Category" required>
          <select
            id="prod-cat"
            className={inputBaseClass}
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FormField>

        <FormField id="prod-price" label="Price (₹)" required>
          <input
            id="prod-price"
            className={`${inputBaseClass} font-mono`}
            type="number"
            min="0"
            value={form.price}
            onChange={(e) => set("price", e.target.value)}
            placeholder="0"
          />
        </FormField>

        <FormField id="prod-stock" label="Stock Quantity" required>
          <input
            id="prod-stock"
            className={`${inputBaseClass} font-mono`}
            type="number"
            min="0"
            value={form.stock}
            onChange={(e) => set("stock", e.target.value)}
            placeholder="0"
          />
        </FormField>

        <FormField id="prod-mfg" label="Manufacturer" required>
          <select
            id="prod-mfg"
            className={inputBaseClass}
            value={form.manufacturer}
            onChange={(e) => set("manufacturer", e.target.value)}
          >
            {MANUFACTURERS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </FormField>

        <FormField id="prod-status" label="Status">
          <select
            id="prod-status"
            className={inputBaseClass}
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </FormField>
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
          Prescription Required
        </span>
        <div className="flex flex-wrap gap-4">
          {[false, true].map((v) => (
            <label
              key={String(v)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-800 cursor-pointer hover:bg-slate-50"
            >
              <input
                type="radio"
                name="prod-rx"
                checked={form.prescription === v}
                onChange={() => set("prescription", v)}
                className="h-4 w-4 accent-green-700"
              />
              {v ? "Yes (Rx Required)" : "No (OTC)"}
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" onClick={() => onSave(form)}>
          {initial ? "Save Changes" : "Add Product"}
        </Button>
      </div>
    </div>
  );
}

function Sidebar({ active, setActive, mobileOpen, setMobileOpen }) {
  const navContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-700 text-white">
            <FirstAidKit size={19} weight="fill" aria-hidden="true" />
          </span>
          <div>
            <div className="font-heading text-base font-bold text-slate-900 leading-none">MediStore</div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-1">
              Dispensary Console
            </div>
          </div>
        </div>
        {setMobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin menu"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Admin sections" className="flex-1 p-3 space-y-1">
        <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Operations
        </div>
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                setActive(id);
                setMobileOpen?.(false);
              }}
              className={[
                "w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors text-left",
                isActive
                  ? "bg-emerald-50 text-green-800 border border-emerald-200"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent",
              ].join(" ")}
            >
              <Icon size={18} weight={isActive ? "fill" : "regular"} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-green-800 font-bold text-sm">
            A
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">Admin Pharmacist</div>
            <div className="text-[11px] text-slate-500 truncate">admin@medistore.in</div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white min-h-[calc(100vh-65px)]">
        {navContent}
      </aside>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex bg-slate-900/40" onClick={() => setMobileOpen(false)}>
          <aside className="w-64 bg-white h-full shadow-xl" onClick={(e) => e.stopPropagation()}>
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

function Dashboard({ products, orders }) {
  const [showTableView, setShowTableView] = useState(false);

  const totalRevenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const deliveredRevenue = orders.filter((o) => o.status === "delivered").reduce((s, o) => s + o.total, 0);
  const totalOrders = orders.length;
  const lowStock = products.filter((p) => p.stock > 0 && p.stock < 30).length;
  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const deliveredOrders = orders.filter((o) => o.status === "delivered").length;

  const revenueData = getRevenueData(orders);
  const maxRevenue = Math.max(...revenueData.map((d) => d.revenue), 1);
  const lastMonth = revenueData[revenueData.length - 1]?.revenue || 0;
  const prevMonth = revenueData[revenueData.length - 2]?.revenue || 0;
  const growthPct = prevMonth > 0 ? Math.round(((lastMonth - prevMonth) / prevMonth) * 100) : 0;

  const recentOrders = orders.slice(0, 6);
  const topProducts = [...products].sort((a, b) => b.sold - a.sold).slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">Dispensary Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time revenue, order fulfillment, and stock health metrics
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          Icon={CurrencyInr}
          label="Total Revenue"
          value={`₹${totalRevenue.toLocaleString()}`}
          sub={`₹${deliveredRevenue.toLocaleString()} delivered`}
          tone="success"
        />
        <KpiCard
          Icon={ShoppingBag}
          label="Total Orders"
          value={totalOrders}
          sub={`${deliveredOrders} delivered`}
          tone="info"
        />
        <KpiCard
          Icon={Pill}
          label="Active Products"
          value={products.length}
          sub={`${products.filter((p) => p.status === "active").length} active in catalog`}
          tone="purple"
        />
        <KpiCard
          Icon={Warning}
          label="Low Stock Alerts"
          value={lowStock}
          sub={`${pendingOrders} orders pending`}
          tone="danger"
        />
      </div>

      {/* Revenue + Status Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">Revenue Overview</h2>
              <p className="text-xs text-slate-500">Last 6 months (excluding cancelled orders)</p>
            </div>
            <div className="flex items-center gap-2">
              {growthPct !== 0 && (
                <Badge tone={growthPct > 0 ? "success" : "rx"} mono>
                  {growthPct > 0 ? (
                    <TrendUp size={13} weight="bold" aria-hidden="true" />
                  ) : (
                    <TrendDown size={13} weight="bold" aria-hidden="true" />
                  )}
                  {Math.abs(growthPct)}%
                </Badge>
              )}
              <button
                type="button"
                onClick={() => setShowTableView((v) => !v)}
                className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                {showTableView ? "Chart View" : "Data Table"}
              </button>
            </div>
          </div>

          {showTableView ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-4">Month</th>
                    <th className="py-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {revenueData.map((d) => (
                    <tr key={`${d.month}-${d.year}`}>
                      <td className="py-2.5 pr-4 font-medium text-slate-800">
                        {d.month} {d.year}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        ₹{d.revenue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-end gap-3 h-44 pt-4" role="img" aria-label="6 month revenue bar chart">
              {revenueData.map((d, i) => {
                const barHeight = Math.max(6, Math.round((d.revenue / maxRevenue) * 124));
                const isLatest = i === revenueData.length - 1;
                return (
                  <div key={`${d.month}-${d.year}`} className="flex-1 flex flex-col items-center gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                      {d.revenue > 0 ? `₹${Math.round(d.revenue / 1000)}k` : "₹0"}
                    </span>
                    <div
                      title={`${d.month} ${d.year}: ₹${d.revenue.toLocaleString()}`}
                      className={`w-full max-w-[48px] rounded-t-lg transition-all ${
                        isLatest ? "bg-green-700" : "bg-emerald-500/65 hover:bg-green-600"
                      }`}
                      style={{ height: barHeight }}
                    />
                    <span className="text-xs font-semibold text-slate-600">{d.month}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-heading text-base font-bold text-slate-900">Order Status</h2>
          <p className="text-xs text-slate-500 mb-4">Current fulfillment breakdown</p>
          <div className="space-y-3">
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
              const count = orders.filter((o) => o.status === key).length;
              const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
              return (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800">{cfg.label}</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${cfg.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Orders + Top Products */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-heading text-base font-bold text-slate-900">Recent Orders</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="px-5 py-3">Order ID</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono font-bold text-sky-700">
                      #{o.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900">{o.customer}</td>
                    <td className="px-5 py-3 font-mono font-bold text-slate-900 tabular-nums">
                      ₹{o.total.toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 tabular-nums">{o.date}</td>
                  </tr>
                ))}
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                      No orders recorded yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-heading text-base font-bold text-slate-900 mb-4">Top Products</h2>
          <div className="space-y-3">
            {topProducts.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <MedicineArt category={p.category} name={p.name} variant="thumb" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-900">{p.name}</div>
                  <div className="font-mono text-xs text-slate-500 tabular-nums">
                    {p.sold.toLocaleString()} dispensed
                  </div>
                </div>
                <div className="font-mono text-sm font-bold text-slate-900 tabular-nums shrink-0">
                  ₹{p.price}
                </div>
              </div>
            ))}
            {topProducts.length === 0 && (
              <p className="text-sm text-slate-500 py-4 text-center">No products available</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Products({ products, setProducts }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [deleteProduct, setDeleteProduct] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const filtered = products.filter((p) => {
    if (catFilter !== "All" && p.category !== catFilter) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleAdd = async (form) => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API}/api/admin/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          price: Number(form.price),
          originalPrice: Number(form.price),
          icon: form.icon || "Rx",
          color: form.color || "#DCFCE7",
          description: "New product",
          dosage: "Standard",
          prescriptionRequired: form.prescription,
          manufacturer: form.manufacturer,
          inStock: Number(form.stock) > 0,
          stock: Number(form.stock),
          isActive: true,
        }),
      });
      if (!res.ok) throw new Error("Failed to add");
      const p = await res.json();
      const newP = {
        ...p,
        prescription: p.prescriptionRequired,
        stock: p.inStock ? Number(form.stock) : 0,
        sold: 0,
        status: "active",
      };
      setProducts((prev) => [newP, ...prev]);
      setShowAdd(false);
      showToast("Product added successfully!");
    } catch {
      showToast("Error adding product", "danger");
    }
  };

  const handleEdit = async (form) => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API}/api/admin/products/${editProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          price: Number(form.price),
          originalPrice: Number(form.price),
          prescriptionRequired: form.prescription,
          manufacturer: form.manufacturer,
          inStock: Number(form.stock) > 0,
          stock: Number(form.stock),
        }),
      });
      if (!res.ok) throw new Error("Failed to edit");
      const p = await res.json();
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, ...form, price: Number(form.price), stock: Number(form.stock) } : item
        )
      );
      setEditProduct(null);
      showToast("Product updated successfully!");
    } catch {
      showToast("Error updating product", "danger");
    }
  };

  const handleDelete = async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API}/api/admin/products/${deleteProduct.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete");
      setProducts((prev) => prev.filter((p) => p.id !== deleteProduct.id));
      setDeleteProduct(null);
      showToast("Product deleted.", "danger");
    } catch {
      showToast("Error deleting product", "danger");
    }
  };

  const toggleStatus = async (id) => {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    const newStatus = product.status === "active" ? "inactive" : "active";
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API}/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: newStatus === "active" }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, status: newStatus } : p)));
      showToast(`Product is now ${newStatus}`);
    } catch {
      showToast("Error updating status", "danger");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">Products</h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">{products.length} total formulations</p>
        </div>
        <Button variant="primary" size="md" onClick={() => setShowAdd(true)}>
          <Plus size={16} weight="bold" aria-hidden="true" />
          Add Product
        </Button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-700 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 sm:w-48"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                {["Product", "Category", "Price", "Stock", "Sold", "Type", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <MedicineArt category={p.category} name={p.name} variant="thumb" />
                      <div>
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">{p.manufacturer}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone="neutral">{p.category}</Badge>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900 tabular-nums">₹{p.price}</td>
                  <td className="px-4 py-3.5 font-mono font-semibold tabular-nums">
                    <span
                      className={
                        p.stock === 0 ? "text-red-600" : p.stock < 30 ? "text-amber-700" : "text-slate-800"
                      }
                    >
                      {p.stock === 0 ? "Out of Stock" : p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-600 tabular-nums">{p.sold?.toLocaleString()}</td>
                  <td className="px-4 py-3.5">
                    <Badge tone={p.prescription ? "rx" : "success"} mono>
                      {p.prescription ? "Rx" : "OTC"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={p.status === "active"}
                      onClick={() => toggleStatus(p.id)}
                      className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700"
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                          p.status === "active" ? "bg-green-700" : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform mt-0.5 ${
                            p.status === "active" ? "translate-x-4.5" : "translate-x-0.5"
                          }`}
                        />
                      </span>
                      {p.status === "active" ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditProduct(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                      >
                        <PencilSimple size={13} weight="bold" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteProduct(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-50 border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash size={13} weight="bold" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">No products found</div>
          )}
        </div>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Product" maxWidth="max-w-2xl">
        <ProductForm onSave={handleAdd} onCancel={() => setShowAdd(false)} />
      </Modal>

      <Modal open={Boolean(editProduct)} onClose={() => setEditProduct(null)} title="Edit Product" maxWidth="max-w-2xl">
        {editProduct && (
          <ProductForm initial={editProduct} onSave={handleEdit} onCancel={() => setEditProduct(null)} />
        )}
      </Modal>

      <Modal open={Boolean(deleteProduct)} onClose={() => setDeleteProduct(null)} title="Delete Product" maxWidth="max-w-md">
        {deleteProduct && (
          <div className="text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-200">
              <Trash size={22} weight="duotone" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-600">Are you sure you want to delete</p>
              <p className="font-heading text-base font-bold text-slate-900">{deleteProduct.name}?</p>
              <p className="text-xs text-slate-500">This will deactivate the formulation in your catalog.</p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="outline" onClick={() => setDeleteProduct(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDelete}>
                Yes, Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${
            toast.type === "danger" ? "bg-red-700" : "bg-slate-900"
          }`}
        >
          {toast.type === "danger" ? (
            <Trash size={17} weight="fill" aria-hidden="true" />
          ) : (
            <CheckCircle size={17} weight="fill" className="text-emerald-400" aria-hidden="true" />
          )}
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function Orders({ orders, setOrders }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewOrder, setViewOrder] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (
      search &&
      !o.id.toLowerCase().includes(search.toLowerCase()) &&
      !o.customer.toLowerCase().includes(search.toLowerCase())
    )
      return false;
    return true;
  });

  const updateStatus = async (id, status) => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API}/api/admin/orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: status.toUpperCase() }),
      });
      if (!res.ok) throw new Error("Failed to update");
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      showToast("Order status updated!");
      if (viewOrder?.id === id) setViewOrder((v) => ({ ...v, status }));
    } catch {
      showToast("Error updating status");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">Orders</h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">{orders.length} total orders</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", ...Object.keys(STATUS_CONFIG)].map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={[
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "border-green-700 bg-emerald-50 text-green-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
              ].join(" ")}
            >
              {st === "all" ? "All Orders" : STATUS_CONFIG[st].label}{" "}
              {st !== "all" && `(${orders.filter((o) => o.status === st).length})`}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="relative max-w-xs">
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search order ID or customer"
              placeholder="Search order ID or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                {["Order ID", "Customer", "Items", "Total", "Status", "Date", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 font-mono font-bold text-sky-700">
                    #{o.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900">{o.customer}</div>
                    <div className="text-xs text-slate-500">{o.phone}</div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 tabular-nums">
                    {o.items.length} item{o.items.length !== 1 ? "s" : ""}
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900 tabular-nums">
                    ₹{o.total.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">{o.date}</td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => setViewOrder(o)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <Eye size={14} aria-hidden="true" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">No orders found</div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(viewOrder)}
        onClose={() => setViewOrder(null)}
        title={viewOrder ? `Order #${viewOrder.id.slice(0, 8).toUpperCase()}` : ""}
        maxWidth="max-w-2xl"
      >
        {viewOrder && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Customer Info
                </div>
                {[
                  ["Name", viewOrder.customer],
                  ["Email", viewOrder.email],
                  ["Phone", viewOrder.phone],
                  ["Address", viewOrder.address],
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <span className="text-slate-500 w-16 shrink-0 font-medium">{k}</span>
                    <span className="font-semibold text-slate-900 break-words">{v}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Order Fulfillment
                </div>
                <div>
                  <div className="text-xs text-slate-500">Date</div>
                  <div className="text-sm font-semibold text-slate-900">{viewOrder.date}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-1.5">Update Status</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                      const active = viewOrder.status === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => updateStatus(viewOrder.id, key)}
                          className={[
                            "rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors",
                            active
                              ? "border-green-700 bg-emerald-50 text-green-800"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100",
                          ].join(" ")}
                        >
                          {cfg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {viewOrder.prescriptionUrl && (
                  <div className="pt-1">
                    <a
                      href={viewOrder.prescriptionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 underline hover:text-sky-900"
                    >
                      <FileText size={14} weight="fill" aria-hidden="true" />
                      View Attached Prescription
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Order Items
              </div>
              <div className="divide-y divide-slate-200">
                {viewOrder.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="font-mono text-xs text-slate-500 tabular-nums">
                        Qty: {item.qty} × ₹{item.price}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-slate-900 tabular-nums">
                      ₹{(item.qty * item.price).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-slate-300 pt-3 mt-2 text-base font-bold text-slate-900">
                <span>Total</span>
                <span className="font-mono text-green-700 tabular-nums">
                  ₹{viewOrder.total.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"
        >
          <CheckCircle size={17} weight="fill" className="text-emerald-400" aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  );
}

function Inventory({ products, setProducts }) {
  const [editStock, setEditStock] = useState(null);
  const [newStock, setNewStock] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const lowStock = products.filter((p) => p.stock > 0 && p.stock < 30);
  const outOfStock = products.filter((p) => p.stock === 0);
  const healthy = products.filter((p) => p.stock >= 30);

  const saveStock = async () => {
    const val = parseInt(newStock, 10);
    if (isNaN(val) || val < 0) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API}/api/admin/products/${editStock.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ stock: val, inStock: val > 0 }),
      });
      if (!res.ok) throw new Error("Failed to update stock");
      setProducts((prev) => prev.map((p) => (p.id === editStock.id ? { ...p, stock: val } : p)));
      setEditStock(null);
      setNewStock("");
      showToast("Stock updated!");
    } catch {
      showToast("Error updating stock");
    }
  };

  const StockRow = ({ p }) => (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3.5 border-b border-slate-100 last:border-b-0">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <MedicineArt category={p.category} name={p.name} variant="thumb" />
        <div className="min-w-0">
          <div className="font-semibold text-sm text-slate-900 truncate">{p.name}</div>
          <div className="text-xs text-slate-500 truncate">
            {p.category} · {p.manufacturer}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-5">
        <div className="text-center min-w-[64px]">
          <div
            className={`font-mono text-lg font-bold tabular-nums ${
              p.stock === 0 ? "text-red-600" : p.stock < 30 ? "text-amber-700" : "text-green-700"
            }`}
          >
            {p.stock}
          </div>
          <div className="text-[11px] text-slate-500">units</div>
        </div>

        <div className="w-32 hidden sm:block">
          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mb-1">
            <div
              className={`h-full rounded-full ${
                p.stock === 0 ? "bg-red-600" : p.stock < 30 ? "bg-amber-500" : "bg-green-700"
              }`}
              style={{ width: `${Math.min(100, (p.stock / 1000) * 100)}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500">
            {p.stock === 0 ? "Out of stock" : p.stock < 30 ? "Low stock" : "Healthy"}
          </div>
        </div>

        <Button
          variant="subtle"
          size="sm"
          onClick={() => {
            setEditStock(p);
            setNewStock(String(p.stock));
          }}
        >
          Update Stock
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">Inventory</h1>
        <p className="mt-1 text-sm text-slate-600">Monitor and replenish dispensary stock levels</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 flex items-center gap-3.5">
          <CheckCircle size={28} weight="duotone" className="text-green-700 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-heading text-2xl font-extrabold text-green-900 tabular-nums">
              {healthy.length}
            </div>
            <div className="text-xs font-semibold text-green-800">Healthy Stock</div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 flex items-center gap-3.5">
          <Warning size={28} weight="duotone" className="text-amber-700 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-heading text-2xl font-extrabold text-amber-900 tabular-nums">
              {lowStock.length}
            </div>
            <div className="text-xs font-semibold text-amber-800">Low Stock (under 30)</div>
          </div>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50/80 p-5 flex items-center gap-3.5">
          <Prohibit size={28} weight="duotone" className="text-red-700 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-heading text-2xl font-extrabold text-red-900 tabular-nums">
              {outOfStock.length}
            </div>
            <div className="text-xs font-semibold text-red-800">Out of Stock</div>
          </div>
        </div>
      </div>

      {outOfStock.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-white overflow-hidden">
          <div className="px-5 py-3 bg-red-50 border-b border-red-200 text-xs font-bold uppercase tracking-wider text-red-800 flex items-center gap-2">
            <Prohibit size={15} weight="bold" aria-hidden="true" />
            Out of Stock — Restock Immediately
          </div>
          {outOfStock.map((p) => (
            <StockRow key={p.id} p={p} />
          ))}
        </div>
      )}

      {lowStock.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-white overflow-hidden">
          <div className="px-5 py-3 bg-amber-50 border-b border-amber-200 text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-2">
            <Warning size={15} weight="bold" aria-hidden="true" />
            Low Stock — Reorder Soon
          </div>
          {lowStock.map((p) => (
            <StockRow key={p.id} p={p} />
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900 flex items-center gap-2">
          <CheckCircle size={16} weight="fill" className="text-green-700" aria-hidden="true" />
          All Products
        </div>
        {[...outOfStock, ...lowStock, ...healthy].map((p) => (
          <StockRow key={p.id} p={p} />
        ))}
      </div>

      <Modal
        open={Boolean(editStock)}
        onClose={() => setEditStock(null)}
        title={editStock ? `Update Stock — ${editStock.name}` : ""}
        maxWidth="max-w-sm"
      >
        {editStock && (
          <div className="space-y-4 text-center">
            <div className="flex justify-center">
              <MedicineArt category={editStock.category} name={editStock.name} variant="thumb" />
            </div>
            <div>
              <div className="font-heading text-base font-bold text-slate-900">{editStock.name}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Current stock: <strong className="font-mono text-slate-900">{editStock.stock} units</strong>
              </div>
            </div>
            <FormField id="stock-qty" label="New Stock Quantity">
              <input
                id="stock-qty"
                type="number"
                min="0"
                autoFocus
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className={`${inputBaseClass} text-center font-mono text-2xl font-bold`}
              />
            </FormField>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="outline" onClick={() => setEditStock(null)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={saveStock}>
                Save Stock
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"
        >
          <CheckCircle size={17} weight="fill" className="text-emerald-400" aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default function Admin() {
  const [page, setPage] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch(`${API}/api/products?limit=1000`)
      .then((res) => res.json())
      .then((data) => {
        setProducts(
          (data.products || []).map((p) => ({
            ...p,
            prescription: p.prescriptionRequired,
            stock: p.stock ?? (p.inStock ? 100 : 0),
            sold: (p.reviews || 0) * 10,
            status: p.isActive !== false ? "active" : "inactive",
          }))
        );
      })
      .catch(console.error);

    fetch(`${API}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data)) return;
        setOrders(
          data.map((o) => ({
            id: o.id,
            customer: o.user?.name || "Unknown",
            email: o.user?.email || "N/A",
            phone: o.user?.phone || "N/A",
            items: (o.items || []).map((item) => ({
              name: item.product?.name || "Unknown Product",
              qty: item.quantity,
              price: item.priceAtTime,
            })),
            total: o.totalAmount,
            status: o.status.toLowerCase(),
            date: new Date(o.createdAt).toLocaleDateString(),
            rawDate: o.createdAt,
            address: o.user?.address || "N/A",
            prescriptionUrl: o.prescriptionUrl || null,
          }))
        );
      })
      .catch(console.error);
  }, []);

  return (
    <div className="flex min-h-[calc(100vh-65px)] bg-slate-50 text-slate-900">
      <Sidebar active={page} setActive={setPage} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
          <span className="font-heading text-sm font-bold text-slate-900 capitalize">{page}</span>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
          >
            <List size={15} weight="bold" aria-hidden="true" />
            Admin Menu
          </button>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          {page === "dashboard" && <Dashboard products={products} orders={orders} />}
          {page === "products" && <Products products={products} setProducts={setProducts} />}
          {page === "orders" && <Orders orders={orders} setOrders={setOrders} />}
          {page === "inventory" && <Inventory products={products} setProducts={setProducts} />}
        </div>
      </div>
    </div>
  );
}
