import React, { useState, useRef } from "react";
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
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import MedicineArt from "../components/MedicineArt";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import FormField, { inputBaseClass } from "../components/ui/FormField";

export default function CartPage({ cart, setCart, setPage, showToast }) {
  const [showCheckout, setShowCheckout] = useState(false);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [errors, setErrors] = useState({});
  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const errorSummaryRef = useRef(null);

  const rxRequired = cart.some((item) => item.prescriptionRequired || item.prescription);
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const delivery = subtotal >= 499 ? 0 : 49;
  const discount = Math.round(subtotal * 0.05);
  const total = subtotal + delivery - discount;

  const updateQty = (id, delta) => {
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i)));
  };

  const remove = (id) => setCart((prev) => prev.filter((i) => i.id !== id));

  const validateField = (field, value) => {
    if (field === "phone") {
      return !value.trim() || value.trim().length < 10
        ? "Valid phone number is required (minimum 10 digits)"
        : undefined;
    }
    if (field === "address") {
      return !value.trim() || value.trim().length < 10
        ? "Full delivery address is required (minimum 10 characters)"
        : undefined;
    }
    if (field === "prescription") {
      return rxRequired && !value ? "Prescription file is required for Rx medicines in your cart" : undefined;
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
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      if (user?.phone) setPhone(user.phone);
      if (user?.address) setAddress(user.address);
    } catch {}
    setShowCheckout(true);
  };

  const validateAndPlaceOrder = () => {
    const errs = {};
    const phoneErr = validateField("phone", phone);
    const addrErr = validateField("address", address);
    const rxErr = validateField("prescription", prescriptionFile);
    if (phoneErr) errs.phone = phoneErr;
    if (addrErr) errs.address = addrErr;
    if (rxErr) errs.prescription = rxErr;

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
      await fetch(`${API}/api/user/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phone: phone.trim(), address: address.trim() }),
      });

      let prescriptionUrl = null;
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
            await fetch(`${API}/api/orders/verify`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            showToast("Payment successful! Your order has been placed.", "success");
            setCart([]);
            setPage("my-orders");
          },
          modal: { ondismiss: () => setPlacing(false) },
          theme: { color: "#15803D" },
        });
        rzp.open();
      } else {
        showToast("Order placed successfully!", "success");
        setCart([]);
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
      prescription: "checkout-rx",
    };

    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <button
            type="button"
            onClick={() => setShowCheckout(false)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 mb-3"
          >
            <ArrowLeft size={16} weight="bold" aria-hidden="true" />
            Back to Cart
          </button>
          <h1 className="font-heading text-3xl font-bold text-slate-900">Checkout</h1>
          <p className="mt-1 text-sm text-slate-600">Confirm delivery details and complete encrypted payment</p>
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
                  <a href={`#${fieldIdMap[key]}`} className="underline hover:text-red-700">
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
                <FormField
                  id="checkout-rx"
                  label="Upload Prescription"
                  required
                  hint="Required for Rx-regulated medicines in your cart (JPG, PNG, WEBP, or PDF)."
                  error={errors.prescription}
                >
                  <label
                    htmlFor="checkout-rx"
                    className={[
                      "flex items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-3.5 cursor-pointer transition-colors",
                      prescriptionFile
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
                        <UploadSimple size={18} weight="bold" className="text-slate-500 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {prescriptionFile ? prescriptionFile.name : "Choose prescription image or PDF"}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-sky-700 shrink-0">
                      {prescriptionFile ? "Change" : "Browse"}
                    </span>
                  </label>
                </FormField>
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
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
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

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={placing}
              onClick={validateAndPlaceOrder}
            >
              {placing ? "Processing..." : `Place Order — ₹${total.toLocaleString()}`}
            </Button>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
              <Lock size={14} weight="bold" className="text-sky-700" aria-hidden="true" />
              Encrypted checkout via Razorpay
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="font-mono text-xs font-bold uppercase tracking-wider text-green-700 mb-1">
          Dispensary Bag
        </div>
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
              <div className="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900">
                <FileText size={18} weight="duotone" className="text-sky-700 shrink-0" aria-hidden="true" />
                <span>
                  Your cart contains <strong>Rx-regulated</strong> formulations. You will be prompted to attach a valid prescription at checkout.
                </span>
              </div>
            )}

            {cart.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <MedicineArt category={item.category} name={item.name} variant="thumb" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-base font-bold text-slate-900 truncate">
                        {item.name}
                      </h3>
                      {(item.prescriptionRequired || item.prescription) && (
                        <Badge tone="rx" mono>
                          Rx
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {item.category} · {item.manufacturer}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      onClick={() => updateQty(item.id, -1)}
                      className="inline-flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-100 rounded-l-lg"
                    >
                      <Minus size={13} weight="bold" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      onClick={() => updateQty(item.id, 1)}
                      className="inline-flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-100 rounded-r-lg"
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
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash size={16} weight="regular" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-22 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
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

            <div className="space-y-2.5 pt-2">
              <Button variant="primary" size="lg" fullWidth onClick={handleProceedToCheckout}>
                Proceed to Checkout
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Button>
              <Button variant="outline" size="md" fullWidth onClick={() => setPage("listing")}>
                Continue Shopping
              </Button>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1">
              <Lock size={14} weight="bold" className="text-sky-700" aria-hidden="true" />
              Encrypted checkout
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
