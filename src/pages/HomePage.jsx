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
  Sparkle,
} from "@phosphor-icons/react";
import { CATEGORY_STYLE, DEFAULT_STYLE, API } from "../utils/theme";
import ProductCard from "../components/ProductCard";
import { CategoryIcon } from "../components/MedicineArt";
import Modal from "../components/ui/Modal";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";

export default function HomePage({
  products,
  setPage,
  setActiveCategory,
  setSelectedProduct,
  onAddToCart,
  categoryData,
  showToast,
  wishlist,
  toggleWishlist,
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
      if (!res.ok) throw new Error("Upload failed");
      await res.json();
      setRxUploaded(true);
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
        title={rxUploaded ? "Prescription Verified & Stored" : "Upload Your Prescription"}
        subtitle={
          rxUploaded
            ? undefined
            : "Submit a valid clinician prescription for Rx-regulated medications. Accepted: JPG, PNG, WEBP, or PDF."
        }
        maxWidth="max-w-md"
      >
        {!rxUploaded ? (
          <div className="space-y-4">
            <label
              className={[
                "block rounded-xl border-2 border-dashed p-7 text-center cursor-pointer transition-colors",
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
              <div className="mt-1 text-xs text-slate-500">JPG, PNG, WEBP, or PDF · Encrypted Cloudinary storage</div>
            </label>

            {rxFile && (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-green-800">
                <FileText size={16} weight="fill" className="shrink-0" aria-hidden="true" />
                <span className="flex-1 truncate">{rxFile.name}</span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {(rxFile.size / 1024).toFixed(0)} KB
                </span>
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
              Your prescription has been uploaded securely. You can now browse Rx-regulated formulations and complete checkout.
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

      {/* Clinical Trust Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-sky-50/60 p-6 sm:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-green-800 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden="true" />
              Licensed Clinical Dispensary · Free Express Delivery ₹499+
            </div>

            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
              Precision Medicine,{" "}
              <span className="text-green-700">Delivered with Care.</span>
            </h1>

            <p className="max-w-xl text-base text-slate-600 leading-relaxed">
              Verified pharmaceutical formulations, chronic-care therapies, and clinical supplements sourced directly from licensed manufacturers with batch-level traceability.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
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
                Upload Rx Prescription
              </Button>
            </div>

            {/* Live Catalog Metrics */}
            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-slate-200/80 max-w-lg">
              {[
                { val: totalProducts > 0 ? `${totalProducts}+` : "100+", label: "Verified Formulations" },
                { val: categoryData.length > 0 ? `${categoryData.length}` : "7", label: "Therapeutic Classes" },
                { val: "2–4 hrs", label: "Express Dispatch" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="font-heading text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                    {m.val}
                  </div>
                  <div className="text-xs font-medium text-slate-600">{m.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Featured Dispensary Picks */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-green-800">
                <Sparkle size={14} weight="fill" aria-hidden="true" />
                Featured Dispensary Picks
              </span>
              <Badge tone="success" dot>
                Live Stock
              </Badge>
            </div>

            <div className="space-y-2.5">
              {products.slice(0, 3).map((p) => {
                const st = CATEGORY_STYLE[p.category] || DEFAULT_STYLE;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedProduct(p);
                      setPage("detail");
                    }}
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
                      <div className="truncate text-xs text-slate-500">
                        {p.manufacturer} · {p.category}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        ₹{p.price}
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-slate-500">
                        {p.prescription ? "Rx" : "OTC"}
                      </div>
                    </div>
                  </button>
                );
              })}
              {products.length === 0 && (
                <div className="py-8 text-center text-sm text-slate-500">
                  Syncing dispensary inventory...
                </div>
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
              View Full Formulary
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      {/* Therapeutic Categories */}
      <section aria-labelledby="categories-heading">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 id="categories-heading" className="font-heading text-2xl font-bold text-slate-900">
              Therapeutic Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {categoryData.length > 0
                ? `Explore ${totalProducts} clinical formulations across ${categoryData.length} specialized departments`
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
                style={{ borderTopWidth: "3px", borderTopColor: st.color }}
              >
                <div
                  className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl border transition-transform group-hover:scale-105"
                  style={{ backgroundColor: st.bg, borderColor: st.border }}
                >
                  <CategoryIcon category={cat.name} size={20} color={st.color} />
                </div>
                <div className="text-sm font-bold text-slate-900 truncate">{cat.name}</div>
                <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.slice(0, 8).map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onClick={() => {
                setSelectedProduct(p);
                setPage("detail");
              }}
              onAddToCart={onAddToCart}
              isWishlisted={wishlist?.some((w) => w.id === p.id)}
              onToggleWishlist={() => toggleWishlist(p)}
            />
          ))}
        </div>
      </section>

      {/* Clinical Standards / Trust Proof */}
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
