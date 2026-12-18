import React, { useState } from "react";
import {
  ArrowRight,
  UploadSimple,
  CheckCircle,
  ShieldCheck,
  Truck,
  Heart,
  Lock,
  FileText,
  FirstAidKit,
  ClipboardText,
  SealCheck,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { CATEGORY_STYLE, DEFAULT_STYLE, API } from "../utils/theme";
import ProductCard from "../components/ProductCard";
import { CategoryIcon } from "../components/MedicineArt";
import SearchBar from "../components/SearchBar";
import Modal from "../components/ui/Modal";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import { ProductCardSkeleton } from "../components/ui/Skeleton";

export default function HomePage({
  products,
  catalogLoading,
  catalogError,
  onRetryCatalog,
  setPage,
  setActiveCategory,
  setSelectedProduct,
  onAddToCart,
  categoryData,
  showToast,
  wishlist,
  toggleWishlist,
  uploadedRx,
  setUploadedRx,
  onOpenHelp,
  onSearchNavigate,
}) {
  const [showRxModal, setShowRxModal] = useState(false);
  const [rxFile, setRxFile] = useState(null);
  const [rxUploading, setRxUploading] = useState(false);
  const [rxUploaded, setRxUploaded] = useState(false);
  const [rxError, setRxError] = useState(null);

  const totalProducts = categoryData.reduce((acc, c) => acc + c.count, 0);

  const handleRxUpload = async () => {
    if (!rxFile) return;
    const token = localStorage.getItem("token");
    if (!token) {
      showToast("Please login first to upload a prescription.", "warning");
      setPage("auth");
      return;
    }
    setRxUploading(true);
    setRxError(null);
    try {
      const formData = new FormData();
      formData.append("prescription", rxFile);
      const res = await fetch(`${API}/api/orders/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      setUploadedRx?.({
        url: data.url,
        fileName: rxFile.name,
        uploadedAt: Date.now(),
      });
      setRxUploaded(true);
      showToast("Prescription stored and ready to attach at checkout.", "success");
    } catch (e) {
      setRxError(e.message || "Upload failed. Please try again.");
    } finally {
      setRxUploading(false);
    }
  };

  const closeRxModal = () => {
    setShowRxModal(false);
    setRxFile(null);
    setRxUploaded(false);
    setRxError(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Prescription Upload Modal */}
      <Modal
        open={showRxModal}
        onClose={closeRxModal}
        title={rxUploaded ? "Prescription Stored for Checkout" : "Upload Your Prescription"}
        subtitle={
          rxUploaded
            ? undefined
            : "Submit a valid clinician prescription for Rx medications. It will stay attached when you check out."
        }
        maxWidth="max-w-md"
      >
        {!rxUploaded ? (
          <div className="space-y-4">
            <label
              className={[
                "block rounded-xl border-2 border-dashed p-7 text-center cursor-pointer transition-colors",
                "focus-within:ring-2 focus-within:ring-sky-700 focus-within:border-sky-700",
                rxFile
                  ? "border-green-600 bg-emerald-50/70"
                  : "border-slate-300 bg-slate-50 hover:border-sky-600 hover:bg-sky-50/40",
              ].join(" ")}
            >
              <input
                type="file"
                accept="image/*,.pdf"
                className="sr-only"
                onChange={(e) => {
                  setRxFile(e.target.files[0]);
                  setRxError(null);
                }}
              />
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200 text-green-700 shadow-2xs">
                <UploadSimple size={22} weight="bold" aria-hidden="true" />
              </div>
              <div className="text-sm font-bold text-slate-900">Select prescription file</div>
              <div className="mt-1 text-xs text-slate-600">JPG, PNG, WEBP, or PDF · Encrypted Cloudinary storage</div>
            </label>

            {rxFile && (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-green-800">
                <FileText size={16} weight="fill" className="shrink-0" aria-hidden="true" />
                <span className="flex-1 truncate">{rxFile.name}</span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {(rxFile.size / 1024).toFixed(0)} KB
                </span>
                <button
                  type="button"
                  aria-label="Remove selected file"
                  onClick={() => setRxFile(null)}
                  className="p-1 rounded hover:bg-emerald-100 text-green-900"
                >
                  <X size={14} weight="bold" aria-hidden="true" />
                </button>
              </div>
            )}

            {rxError && (
              <p role="alert" className="text-xs font-semibold text-red-600">
                {rxError}
              </p>
            )}

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={rxUploading}
              disabled={!rxFile}
              onClick={handleRxUpload}
            >
              {rxUploading ? "Uploading to Vault..." : "Submit Prescription"}
            </Button>
          </div>
        ) : (
          <div className="text-center space-y-4 py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-green-700">
              <CheckCircle size={32} weight="fill" aria-hidden="true" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your prescription <strong>{uploadedRx?.fileName}</strong> is stored and will automatically attach when you proceed to checkout.
            </p>
            <div className="space-y-2.5 pt-2">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => {
                  closeRxModal();
                  setActiveCategory("All");
                  setPage("listing");
                }}
              >
                Browse All Medicines
              </Button>
              <Button variant="outline" size="md" fullWidth onClick={closeRxModal}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Clinical Trust Hero (Flat Apothecary Tint per DESIGN.md) */}
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-green-800">
              <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden="true" />
              Licensed Clinical Dispensary · Free Express Delivery ₹499+
            </div>

            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
              Precision Medicine, <span className="text-green-700">Delivered with Care.</span>
            </h1>

            <p className="max-w-xl text-base text-slate-600 leading-relaxed">
              Verified pharmaceutical formulations, active-salt transparency, and pharmacist prescription review sourced directly from licensed manufacturers.
            </p>

            <div className="max-w-xl">
              <SearchBar
                variant="hero"
                placeholder="Search medicine, active salt (e.g. Metformin), or manufacturer..."
                onSelectProduct={(p) => setSelectedProduct(p)}
                onViewAll={(term) => onSearchNavigate?.(term)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() => {
                  setActiveCategory("All");
                  setPage("listing");
                }}
              >
                Explore Medicines
                <ArrowRight size={17} weight="bold" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  const token = localStorage.getItem("token");
                  if (!token) {
                    showToast("Please login first to upload a prescription.", "warning");
                    setPage("auth");
                    return;
                  }
                  setShowRxModal(true);
                }}
              >
                <UploadSimple size={17} weight="bold" aria-hidden="true" />
                {uploadedRx ? "Update Stored Rx" : "Upload Rx Prescription"}
              </Button>
            </div>

            {uploadedRx && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-green-800">
                <CheckCircle size={15} weight="fill" className="text-green-700 shrink-0" aria-hidden="true" />
                <span>
                  Rx ready for checkout: <strong className="font-semibold">{uploadedRx.fileName}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Right: Featured Dispensary Picks */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-green-800">
                <FirstAidKit size={15} weight="fill" aria-hidden="true" />
                Featured Dispensary Picks
              </span>
              <Badge tone="success" dot>
                {totalProducts > 0 ? `${totalProducts} Formulations` : "Live Stock"}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {catalogLoading && products.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-600">
                  Syncing dispensary inventory...
                </div>
              ) : catalogError ? (
                <div className="py-6 text-center space-y-2">
                  <p className="text-xs font-medium text-red-700">{catalogError}</p>
                  <Button variant="outline" size="sm" onClick={onRetryCatalog}>
                    Retry
                  </Button>
                </div>
              ) : (
                products.slice(0, 3).map((p) => {
                  const st = CATEGORY_STYLE[p.category] || DEFAULT_STYLE;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProduct(p)}
                      className="w-full flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-green-600/40 p-3 text-left transition-all"
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                        style={{ backgroundColor: st.bg, borderColor: st.border }}
                      >
                        <CategoryIcon category={p.category} size={19} color={st.color} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-slate-900">{p.name}</div>
                        <div className="truncate text-xs text-slate-600">
                          {p.manufacturer} · {p.category}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          ₹{p.price}
                        </div>
                        <div className="font-mono text-[10px] font-semibold text-slate-600">
                          {p.prescription ? "Rx" : "OTC"}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <Button
              variant="subtle"
              size="md"
              fullWidth
              className="mt-3.5"
              onClick={() => {
                setActiveCategory("All");
                setPage("listing");
              }}
            >
              View Full Catalog
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      {/* How Prescription Verification Works */}
      <section aria-labelledby="rx-workflow-heading" className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-5">
          <div>
            <h2 id="rx-workflow-heading" className="font-heading text-lg font-bold text-slate-900">
              How Prescription Verification Works
            </h2>
            <p className="text-sm text-slate-600">
              Every Rx-regulated medicine undergoes pharmacist validation before dispatch.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="info" mono>
              2–4 hr Metro Express
            </Badge>
            <button
              type="button"
              onClick={onOpenHelp}
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline"
            >
              Rx Checklist
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              Icon: ClipboardText,
              title: "Upload Clear Prescription",
              desc: "Attach your clinician's JPG, PNG, or PDF prescription once—either here or directly at checkout.",
            },
            {
              Icon: SealCheck,
              title: "Pharmacist Dosage Check",
              desc: "A licensed pharmacist verifies drug strength, quantity, and validity—and notifies you if a clearer copy is needed.",
            },
            {
              Icon: Truck,
              title: "Batch-Tracked Dispatch",
              desc: "Sealed directly from authorized manufacturer stock with temperature-safe delivery to your PIN code.",
            },
          ].map(({ Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700">
                <Icon size={18} weight="duotone" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-heading text-sm font-bold text-slate-900">{title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Therapeutic Categories (Flat 1px borders per DESIGN.md) */}
      <section aria-labelledby="categories-heading">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 id="categories-heading" className="font-heading text-2xl font-bold text-slate-900">
              Therapeutic Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {categoryData.length > 0
                ? `Explore ${totalProducts} clinical formulations across ${categoryData.length} specialized departments`
                : catalogError
                ? "Departments unavailable right now"
                : "Loading therapeutic departments..."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveCategory("All");
              setPage("listing");
            }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 shrink-0"
          >
            Browse all
            <ArrowRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {categoryData.map((cat) => {
            const st = CATEGORY_STYLE[cat.name] || DEFAULT_STYLE;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.name);
                  setPage("listing");
                }}
                className="group rounded-xl border border-slate-200 bg-white p-4 text-center transition-all hover:border-green-600/40 hover:shadow-sm"
              >
                <div
                  className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl border transition-transform group-hover:scale-105"
                  style={{ backgroundColor: st.bg, borderColor: st.border }}
                >
                  <CategoryIcon category={cat.name} size={20} color={st.color} />
                </div>
                <div className="text-sm font-bold text-slate-900 truncate">{cat.name}</div>
                <div className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                  {cat.count} items
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clinical Essentials */}
      <section aria-labelledby="essentials-heading">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 id="essentials-heading" className="font-heading text-2xl font-bold text-slate-900">
              Clinical Essentials
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Most prescribed and frequently dispensed medicines
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveCategory("All");
              setPage("listing");
            }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 shrink-0"
          >
            Full catalog
            <ArrowRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>

        {catalogLoading && products.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : catalogError && products.length === 0 ? (
          <EmptyState
            icon={<WarningCircle size={28} weight="duotone" className="text-red-600" aria-hidden="true" />}
            title="Unable to load clinical catalog"
            description={catalogError}
            actionLabel="Retry Connection"
            onAction={onRetryCatalog}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {products.slice(0, 8).map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onClick={() => setSelectedProduct(p)}
                onAddToCart={onAddToCart}
                isWishlisted={wishlist?.some((w) => w.id === p.id)}
                onToggleWishlist={() => toggleWishlist(p)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Clinical Standards */}
      <section aria-labelledby="standards-heading" className="pb-2">
        <div className="mb-5">
          <h2 id="standards-heading" className="font-heading text-2xl font-bold text-slate-900">
            The MediStore Clinical Standard
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Built for pharmaceutical safety, authenticity, and rapid fulfillment
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: "100% Authentic Batches",
              desc: "Sourced directly from authorized pharma manufacturers with sealed batch verification.",
              Icon: ShieldCheck,
              color: "text-green-700 bg-emerald-50 border-emerald-200",
            },
            {
              title: "Temperature-Safe Dispatch",
              desc: "Express 2–4 hour metro delivery with insulated packaging for sensitive formulations.",
              Icon: Truck,
              color: "text-sky-700 bg-sky-50 border-sky-200",
            },
            {
              title: "Pharmacist Rx Review",
              desc: "Every uploaded prescription is reviewed before dispatch to ensure accurate dosage.",
              Icon: Heart,
              color: "text-rose-700 bg-rose-50 border-rose-200",
            },
            {
              title: "Encrypted Payments",
              desc: "Bank-grade Razorpay checkout supporting UPI, cards, and transparent order receipts.",
              Icon: Lock,
              color: "text-amber-700 bg-amber-50 border-amber-200",
            },
          ].map(({ title, desc, Icon, color }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-5 flex items-start gap-3.5">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${color}`}>
                <Icon size={20} weight="duotone" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-heading text-sm font-bold text-slate-900">{title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
