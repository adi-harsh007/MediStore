import React, { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingCart,
  Minus,
  Plus,
  Trash,
  Truck,
  Lock,
  WarningCircle,
  FileText,
  UploadSimple,
  SealCheck,
  CheckCircle,
  X,
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import MedicineArt from "../components/MedicineArt";
import PincodeEtaChecker from "../components/PincodeEtaChecker";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import FormField, { inputBaseClass } from "../components/ui/FormField";

export default function CartPage({
  cart,
  setCart,
  setPage,
  showToast,
  initialCheckout = false,
  onCheckoutChange,
  uploadedRx,
  setUploadedRx,
  onOpenHelp,
}) {
  const [showCheckout, setShowCheckout] = useState(initialCheckout);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [errors, setErrors] = useState({});
  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const [etaInfo, setEtaInfo] = useState(null);
  const errorSummaryRef = useRef(null);

  useEffect(() => {
    setShowCheckout(initialCheckout);
  }, [initialCheckout]);

  useEffect(() => {
    if (showCheckout) {
      try {
        const user = JSON.parse(localStorage.getItem("user"));
        if (user?.phone && !phone) setPhone(user.phone);
        if (user?.address && !address) setAddress(user.address);
      } catch {}
    }
  }, [showCheckout]);

  const setCheckoutState = (next) => {
    setShowCheckout(next);
    onCheckoutChange?.(next);
  };

  const rxRequired = cart.some((item) => item.prescriptionRequired || item.prescription);
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const delivery = subtotal >= 499 ? 0 : 49;
  const discount = Math.round(subtotal * 0.05);
  const total = subtotal + delivery - discount;

  const isUnserviceablePin = etaInfo && etaInfo.serviceable === false;
  const hasAttachedRx = Boolean(prescriptionFile || uploadedRx?.url);

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const maxStock = typeof i.stock === "number" && i.stock > 0 ? i.stock : Infinity;
        const nextQty = Math.min(maxStock, Math.max(1, i.qty + delta));
        if (delta > 0 && nextQty === i.qty && Number.isFinite(maxStock)) {
          showToast(`Maximum available stock (${maxStock}) reached for ${i.name}.`, "warning");
        }
        return { ...i, qty: nextQty };
      })
    );
  };

  const remove = (id) => {
    const removed = cart.find((i) => i.id === id);
    if (!removed) return;
    setCart((prev) => prev.filter((i) => i.id !== id));
    showToast(`${removed.name} removed from cart`, "info", {
      label: "Undo",
      onClick: () => {
        setCart((prev) => (prev.some((i) => i.id === removed.id) ? prev : [...prev, removed]));
      },
    });
  };

  const validateField = (field, value) => {
    if (field === "phone") {
      const digits = (value || "").replace(/\D/g, "");
      const hasLetters = /[a-zA-Z]/.test(value || "");
      return !digits || digits.length < 10 || digits.length > 15 || hasLetters
        ? "Enter a valid numeric phone number (10–15 digits)"
        : undefined;
    }
    if (field === "address") {
      return !value.trim() || value.trim().length < 10
        ? "Full delivery address is required (minimum 10 characters)"
        : undefined;
    }
    if (field === "prescription") {
      return rxRequired && !value && !uploadedRx?.url
        ? "Prescription file is required for Rx medicines in your cart"
        : undefined;
    }
    return undefined;
  };

  const handleProceedToCheckout = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      showToast("Please login to checkout", "warning");
      setPage("auth");
      return;
    }
    setCheckoutState(true);
  };

  const validateAndPlaceOrder = () => {
    const errs = {};
    const phoneErr = validateField("phone", phone);
    const addrErr = validateField("address", address);
    const rxErr = validateField("prescription", prescriptionFile);
    if (phoneErr) errs.phone = phoneErr;
    if (addrErr) errs.address = addrErr;
    if (rxErr) errs.prescription = rxErr;
    if (isUnserviceablePin) {
      errs.pincode = `PIN ${etaInfo.pincode} is currently unserviceable. Please enter a serviceable delivery PIN.`;
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }
    placeOrder();
  };

  const placeOrder = async () => {
    const token = localStorage.getItem("token");
    setPlacing(true);

    try {
      const profRes = await fetch(`${API}/api/user/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phone: phone.trim(), address: address.trim() }),
      });
      if (profRes.ok) {
        try {
          const existingUser = JSON.parse(localStorage.getItem("user") || "{}");
          localStorage.setItem(
            "user",
            JSON.stringify({ ...existingUser, phone: phone.trim(), address: address.trim() })
          );
        } catch {}
      }

      let prescriptionUrl = uploadedRx?.url || null;
      if (prescriptionFile) {
        const formData = new FormData();
        formData.append("prescription", prescriptionFile);
        const uploadRes = await fetch(`${API}/api/orders/upload`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        if (!uploadRes.ok) throw new Error("Failed to upload prescription");
        const uploadData = await uploadRes.json();
        prescriptionUrl = uploadData.url;
      }

      const orderRes = await fetch(`${API}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          items: cart.map((i) => ({ productId: i.id, quantity: i.qty })),
          prescriptionUrl,
          deliveryPincode: etaInfo?.pincode || null,
          deliveryEta: etaInfo?.etaLabel || null,
        }),
      });
      if (!orderRes.ok) {
        const errData = await orderRes.json().catch(() => ({}));
        throw new Error(errData.error || "Order creation failed");
      }
      const orderData = await orderRes.json();

      if (orderData.useRazorpay) {
        const loadScript = () =>
          new Promise((resolve) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
          });
        const loaded = await loadScript();
        if (!loaded) {
          showToast("Razorpay SDK failed to load.", "error");
          setPlacing(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: orderData.razorpayKeyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "MediStore",
          description: "Payment for your order",
          order_id: orderData.razorpayOrderId,
          prefill: { contact: phone.trim() },
          handler: async function (response) {
            try {
              const verifyRes = await fetch(`${API}/api/orders/verify`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              const verifyData = await verifyRes.json().catch(() => ({}));
              if (!verifyRes.ok) {
                throw new Error(verifyData.error || "Payment signature verification failed");
              }
              showToast("Payment successful! Your order has been placed.", "success");
              setUploadedRx?.(null);
              setCart([]);
              setCheckoutState(false);
              setPage("my-orders");
            } catch (verifyErr) {
              showToast(
                `${verifyErr.message}. Your order is saved as pending—check My Orders before retrying.`,
                "error"
              );
              setPlacing(false);
            }
          },
          modal: { ondismiss: () => setPlacing(false) },
          theme: { color: "#15803D" },
        });
        rzp.open();
      } else {
        showToast("Order placed successfully!", "success");
        setUploadedRx?.(null);
        setCart([]);
        setCheckoutState(false);
        setPage("my-orders");
      }
    } catch (e) {
      console.error(e);
      showToast("Error creating order: " + e.message, "error");
      setPlacing(false);
    }
  };

  if (showCheckout) {
    const errorEntries = Object.entries(errors).filter(([, msg]) => Boolean(msg));
    const fieldIdMap = {
      phone: "checkout-phone",
      address: "checkout-address",
      prescription: "checkout-rx-dropzone",
      pincode: "delivery-pincode-input",
    };

    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-10 space-y-6">
        <div>
          <button
            type="button"
            onClick={() => setCheckoutState(false)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 mb-3 py-1"
          >
            <ArrowLeft size={16} weight="bold" aria-hidden="true" />
            Back to Cart
          </button>
          <h1 className="font-heading text-3xl font-bold text-slate-900">Checkout</h1>
          <p className="mt-1 text-sm text-slate-600">Confirm delivery details, prescription, and encrypted payment</p>
        </div>

        {errorEntries.length > 0 && (
          <div
            ref={errorSummaryRef}
            role="alert"
            tabIndex={-1}
            aria-labelledby="checkout-error-summary"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 outline-none"
          >
            <h2 id="checkout-error-summary" className="font-heading text-sm font-bold flex items-center gap-2">
              <WarningCircle size={18} weight="fill" className="text-red-600" aria-hidden="true" />
              Please fix the following before placing your order:
            </h2>
            <ul className="mt-2 list-disc pl-6 space-y-1 text-xs font-medium">
              {errorEntries.map(([key, message]) => (
                <li key={key}>
                  <a
                    href={`#${fieldIdMap[key]}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById(fieldIdMap[key]);
                      el?.scrollIntoView({ behavior: "smooth", block: "center" });
                      el?.focus();
                    }}
                    className="underline hover:text-red-700"
                  >
                    {message}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <h2 className="font-heading text-lg font-bold text-slate-900">Delivery Details</h2>

              <PincodeEtaChecker
                compact
                onEtaChange={(info) => {
                  setEtaInfo(info);
                  if (errors.pincode) setErrors((er) => ({ ...er, pincode: undefined }));
                }}
              />

              <FormField id="checkout-phone" label="Phone Number" required error={errors.phone}>
                <input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter your 10-digit phone number"
                  value={phone}
                  aria-invalid={Boolean(errors.phone)}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((er) => ({ ...er, phone: undefined }));
                  }}
                  onBlur={() => setErrors((er) => ({ ...er, phone: validateField("phone", phone) }))}
                  className={`${inputBaseClass} ${errors.phone ? "border-red-500 focus:border-red-600 focus:ring-red-500/20" : ""}`}
                />
              </FormField>

              <FormField id="checkout-address" label="Delivery Address" required error={errors.address}>
                <textarea
                  id="checkout-address"
                  rows={3}
                  autoComplete="street-address"
                  placeholder="House/Flat No., Street, Locality, City, State, PIN Code"
                  value={address}
                  aria-invalid={Boolean(errors.address)}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (errors.address) setErrors((er) => ({ ...er, address: undefined }));
                  }}
                  onBlur={() => setErrors((er) => ({ ...er, address: validateField("address", address) }))}
                  className={`${inputBaseClass} ${errors.address ? "border-red-500 focus:border-red-600 focus:ring-red-500/20" : ""}`}
                />
              </FormField>

              {rxRequired && (
                <div className="space-y-3 pt-1">
                  <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-3.5 flex items-start justify-between gap-2.5 text-xs text-sky-950">
                    <div className="flex items-start gap-2.5">
                      <SealCheck size={18} weight="duotone" className="text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="leading-relaxed">
                        <strong>Pharmacist Rx Pre-Check:</strong> Your order enters{" "}
                        <strong>Pending Pharmacist Review</strong> upon placement. If a clearer photo is requested, you can re-upload directly from <strong>My Orders</strong>.
                      </div>
                    </div>
                    {onOpenHelp && (
                      <button
                        type="button"
                        onClick={onOpenHelp}
                        className="text-xs font-semibold text-sky-700 underline shrink-0"
                      >
                        Checklist
                      </button>
                    )}
                  </div>

                  {/* Carried-over Homepage Rx Banner */}
                  {uploadedRx?.url && !prescriptionFile && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-green-900">
                      <span className="inline-flex items-center gap-2 font-semibold truncate">
                        <CheckCircle size={16} weight="fill" className="text-green-700 shrink-0" aria-hidden="true" />
                        <span className="truncate">Attached Rx: {uploadedRx.fileName || "Uploaded prescription"}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setUploadedRx?.(null)}
                        className="text-xs font-semibold text-red-700 hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <FormField
                    id="checkout-rx"
                    label={uploadedRx?.url && !prescriptionFile ? "Or Replace Prescription" : "Upload Prescription"}
                    required={!uploadedRx?.url}
                    hint="Required for Rx-regulated medicines in your cart (JPG, PNG, WEBP, or PDF)."
                    error={errors.prescription}
                  >
                    <div className="space-y-2">
                      <label
                        id="checkout-rx-dropzone"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            document.getElementById("checkout-rx")?.click();
                          }
                        }}
                        htmlFor="checkout-rx"
                        className={[
                          "flex items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-3.5 cursor-pointer transition-colors",
                          "focus:outline-none focus:ring-2 focus:ring-sky-700 focus:border-sky-700",
                          "focus-within:ring-2 focus-within:ring-sky-700 focus-within:border-sky-700",
                          hasAttachedRx
                            ? "border-green-600 bg-emerald-50"
                            : errors.prescription
                            ? "border-red-400 bg-red-50/50"
                            : "border-slate-300 bg-slate-50 hover:border-sky-600",
                        ].join(" ")}
                      >
                        <input
                          id="checkout-rx"
                          type="file"
                          accept="image/*,.pdf"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            setPrescriptionFile(file);
                            setErrors((er) => ({ ...er, prescription: undefined }));
                          }}
                        />
                        <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800 truncate">
                          {prescriptionFile ? (
                            <FileText size={18} weight="fill" className="text-green-700 shrink-0" aria-hidden="true" />
                          ) : (
                            <UploadSimple size={18} weight="bold" className="text-slate-600 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">
                            {prescriptionFile
                              ? prescriptionFile.name
                              : uploadedRx?.url
                              ? "Select a different prescription file"
                              : "Choose prescription image or PDF"}
                          </span>
                        </span>
                        <span className="text-xs font-semibold text-sky-700 shrink-0">
                          {hasAttachedRx ? "Change" : "Browse"}
                        </span>
                      </label>

                      {prescriptionFile && (
                        <div className="flex items-center justify-between text-xs text-slate-600 px-1">
                          <span className="font-mono tabular-nums">{(prescriptionFile.size / 1024).toFixed(0)} KB</span>
                          <button
                            type="button"
                            onClick={() => setPrescriptionFile(null)}
                            className="inline-flex items-center gap-1 text-red-700 font-semibold hover:underline"
                          >
                            <X size={13} weight="bold" aria-hidden="true" />
                            Clear selected file
                          </button>
                        </div>
                      )}
                    </div>
                  </FormField>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-heading text-lg font-bold text-slate-900 mb-4">
                Order Items ({totalQty})
              </h2>
              <div className="divide-y divide-slate-100">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <MedicineArt category={item.category} name={item.name} variant="thumb" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-600 font-mono tabular-nums">
                          Qty: {item.qty} × ₹{item.price}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-bold text-slate-900 tabular-nums shrink-0">
                      ₹{(item.price * item.qty).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-22 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-heading text-lg font-bold text-slate-900">Payment Summary</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({totalQty} items)</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  ₹{subtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Express Delivery</span>
                <span className={`font-mono font-bold tabular-nums ${delivery === 0 ? "text-green-700" : "text-slate-900"}`}>
                  {delivery === 0 ? "FREE" : `₹${delivery}`}
                </span>
              </div>
              {etaInfo?.serviceable && (
                <div className="flex justify-between text-slate-600">
                  <span>Estimated Arrival ({etaInfo.pincode})</span>
                  <span className="font-semibold text-green-800">{etaInfo.etaLabel}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Member Discount (5%)</span>
                <span className="font-mono font-bold text-green-700 tabular-nums">
                  −₹{discount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-baseline border-t border-slate-200 pt-3.5 text-base font-bold text-slate-900">
                <span>Total Payable</span>
                <span className="font-mono text-xl text-green-700 tabular-nums">
                  ₹{total.toLocaleString()}
                </span>
              </div>
            </div>

            {isUnserviceablePin && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                PIN {etaInfo.pincode} is currently unserviceable. Enter a valid serviceable PIN to place this order.
              </div>
            )}

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={placing}
              disabled={isUnserviceablePin}
              onClick={validateAndPlaceOrder}
            >
              {placing ? "Processing..." : `Place Order — ₹${total.toLocaleString()}`}
            </Button>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-600">
              <Lock size={14} weight="bold" className="text-sky-700" aria-hidden="true" />
              Encrypted checkout via Razorpay
            </div>
          </aside>
        </div>

        {/* Sticky Mobile Checkout Action Bar */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <div>
            <div className="text-[11px] font-semibold text-slate-600">Total Payable</div>
            <div className="font-mono text-lg font-bold text-green-700 tabular-nums">₹{total.toLocaleString()}</div>
          </div>
          <Button
            variant="primary"
            size="lg"
            loading={placing}
            disabled={isUnserviceablePin}
            onClick={validateAndPlaceOrder}
          >
            {placing ? "Processing..." : "Place Order"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-10 space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold text-slate-900">Your Cart</h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          {cart.length} formulation{cart.length !== 1 ? "s" : ""} selected
        </p>
      </div>

      {cart.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={28} weight="duotone" className="text-green-700" aria-hidden="true" />}
          title="Your cart is empty"
          description="Explore our clinical formulary to add verified medicines and health essentials."
          actionLabel="Browse Medicines"
          onAction={() => setPage("listing")}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {subtotal < 499 && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
                <Truck size={18} weight="duotone" className="text-amber-700 shrink-0" aria-hidden="true" />
                <span>
                  Add <span className="font-mono tabular-nums">₹{499 - subtotal}</span> more to unlock free express delivery
                </span>
              </div>
            )}

            {rxRequired && (
              <div className="flex items-start sm:items-center justify-between gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900">
                <div className="flex items-start sm:items-center gap-2.5">
                  <FileText size={18} weight="duotone" className="text-sky-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                  <span>
                    {uploadedRx?.url ? (
                      <>
                        Your cart contains <strong>Rx-regulated</strong> formulations. Stored prescription (<strong>{uploadedRx.fileName}</strong>) is ready to attach at checkout.
                      </>
                    ) : (
                      <>
                        Your cart contains <strong>Rx-regulated</strong> formulations. You will attach your prescription at checkout for pharmacist review.
                      </>
                    )}
                  </span>
                </div>
              </div>
            )}

            {cart.map((item) => {
              const maxStock = typeof item.stock === "number" && item.stock > 0 ? item.stock : Infinity;
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    <MedicineArt category={item.category} name={item.name} variant="thumb" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="font-heading text-base font-bold text-slate-900 truncate">
                          {item.name}
                        </h2>
                        {(item.prescriptionRequired || item.prescription) && (
                          <Badge tone="rx" mono>
                            Rx
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        {item.category} · {item.manufacturer}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div
                      role="group"
                      aria-label={`Quantity for ${item.name}`}
                      className="inline-flex items-center rounded-lg border border-slate-300 bg-white"
                    >
                      <button
                        type="button"
                        disabled={item.qty <= 1}
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => updateQty(item.id, -1)}
                        className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded-l-lg"
                      >
                        <Minus size={13} weight="bold" aria-hidden="true" />
                      </button>
                      <span
                        aria-live="polite"
                        className="w-8 text-center font-mono text-xs font-bold text-slate-900 tabular-nums"
                      >
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={item.qty >= maxStock}
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => updateQty(item.id, 1)}
                        className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded-r-lg"
                      >
                        <Plus size={13} weight="bold" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="font-mono text-base font-bold text-slate-900 tabular-nums min-w-[72px] text-right">
                      ₹{(item.price * item.qty).toLocaleString()}
                    </span>

                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash size={17} weight="regular" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-22 space-y-4">
            <PincodeEtaChecker onEtaChange={setEtaInfo} />

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="font-heading text-lg font-bold text-slate-900">Order Summary</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal ({totalQty} items)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    ₹{subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery</span>
                  <span className={`font-mono font-bold tabular-nums ${delivery === 0 ? "text-green-700" : "text-slate-900"}`}>
                    {delivery === 0 ? "FREE" : `₹${delivery}`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Member Discount (5%)</span>
                  <span className="font-mono font-bold text-green-700 tabular-nums">
                    −₹{discount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-baseline border-t border-slate-200 pt-3.5 text-base font-bold text-slate-900">
                  <span>Total</span>
                  <span className="font-mono text-xl text-green-700 tabular-nums">
                    ₹{total.toLocaleString()}
                  </span>
                </div>
              </div>

              {isUnserviceablePin && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                  PIN {etaInfo.pincode} is currently unserviceable. Enter another PIN code above to continue.
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={isUnserviceablePin}
                  onClick={handleProceedToCheckout}
                >
                  Proceed to Checkout
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </Button>
                <Button variant="outline" size="md" fullWidth onClick={() => setPage("listing")}>
                  Continue Shopping
                </Button>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-600 pt-1">
                <Lock size={14} weight="bold" className="text-sky-700" aria-hidden="true" />
                Encrypted checkout
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Sticky Mobile Cart Action Bar */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <div>
            <div className="text-[11px] font-semibold text-slate-600">Total ({totalQty} items)</div>
            <div className="font-mono text-lg font-bold text-green-700 tabular-nums">₹{total.toLocaleString()}</div>
          </div>
          <Button
            variant="primary"
            size="lg"
            disabled={isUnserviceablePin}
            onClick={handleProceedToCheckout}
          >
            Checkout
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  );
}
