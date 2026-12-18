import React, { useState, useEffect, useCallback } from "react";
import {
  Clock,
  CheckCircle,
  Truck,
  Package,
  XCircle,
  CaretDown,
  CircleNotch,
  Check,
  FileText,
  UploadSimple,
  WarningCircle,
  SealCheck,
  X,
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import MedicineArt from "../components/MedicineArt";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";

const STATUS_STEPS = ["PENDING", "PAID", "SHIPPED", "DELIVERED"];

const STATUS_META = {
  PENDING: { label: "Order Placed", tone: "warning", Icon: Clock },
  PROCESSING: { label: "Processing", tone: "info", Icon: Clock },
  PAID: { label: "Payment Confirmed", tone: "info", Icon: CheckCircle },
  SHIPPED: { label: "Shipped", tone: "purple", Icon: Truck },
  DELIVERED: { label: "Delivered", tone: "success", Icon: Package },
  CANCELLED: { label: "Cancelled", tone: "rx", Icon: XCircle },
};

const RX_STATUS_META = {
  NOT_REQUIRED: { label: "OTC / No Rx Needed", tone: "neutral" },
  PENDING_REVIEW: { label: "Pharmacist Review Pending", tone: "warning" },
  APPROVED: { label: "Rx Approved", tone: "success" },
  REJECTED: { label: "Rx Rejected — Re-upload Needed", tone: "rx" },
};

export default function MyOrdersPage({ setPage, onOpenHelp }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [reuploadFiles, setReuploadFiles] = useState({});
  const [reuploadingId, setReuploadingId] = useState(null);
  const [reuploadMsg, setReuploadMsg] = useState({});

  const fetchOrders = useCallback(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setPage("auth");
      return;
    }
    setLoading(true);
    setLoadError(null);
    fetch(`${API}/api/orders/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (r.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setPage("auth");
          throw new Error("Session expired");
        }
        if (!r.ok) throw new Error("Failed to load orders");
        return r.json();
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setOrders(list);
        const firstRejected = list.find(
          (o) => o.rxStatus === "REJECTED" && o.status !== "CANCELLED" && o.status !== "DELIVERED"
        );
        if (firstRejected) setExpandedOrder(firstRejected.id);
      })
      .catch((err) => {
        if (err.message !== "Session expired") {
          setLoadError(err.message || "Unable to fetch order history");
        }
      })
      .finally(() => setLoading(false));
  }, [setPage]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const getStepIndex = (status) => {
    if (status === "PROCESSING") return 0;
    return STATUS_STEPS.indexOf(status);
  };

  const handleRxReupload = async (orderId) => {
    const file = reuploadFiles[orderId];
    if (!file) return;
    const token = localStorage.getItem("token");
    setReuploadingId(orderId);
    setReuploadMsg((prev) => ({ ...prev, [orderId]: null }));

    try {
      const formData = new FormData();
      formData.append("prescription", file);
      const uploadRes = await fetch(`${API}/api/orders/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("Failed to upload replacement prescription.");
      const { url } = await uploadRes.json();

      const updateRes = await fetch(`${API}/api/orders/${orderId}/prescription`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ prescriptionUrl: url }),
      });
      const updatedOrder = await updateRes.json();
      if (!updateRes.ok) throw new Error(updatedOrder.error || "Could not attach prescription.");

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));
      setReuploadFiles((prev) => ({ ...prev, [orderId]: null }));
      setReuploadMsg((prev) => ({
        ...prev,
        [orderId]: { type: "success", text: "Replacement prescription submitted for pharmacist review." },
      }));
    } catch (err) {
      setReuploadMsg((prev) => ({
        ...prev,
        [orderId]: { type: "error", text: err.message || "Failed to update prescription." },
      }));
    } finally {
      setReuploadingId(null);
    }
  };

  const rejectedOrders = orders.filter(
    (o) => o.rxStatus === "REJECTED" && o.status !== "CANCELLED" && o.status !== "DELIVERED"
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center space-y-3">
        <CircleNotch size={34} weight="bold" className="mx-auto animate-spin text-green-700" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">Loading your orders...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={<WarningCircle size={28} weight="duotone" className="text-red-600" aria-hidden="true" />}
          title="Could not load your orders"
          description={loadError}
          actionLabel="Retry"
          onAction={fetchOrders}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-bold text-slate-900">My Orders</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track pharmacist prescription verification, delivery ETA, and fulfillment status
          </p>
        </div>
        {onOpenHelp && (
          <button
            type="button"
            onClick={onOpenHelp}
            className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline"
          >
            Prescription Checklist
          </button>
        )}
      </div>

      {/* Top Action-Required Banner for Rejected Prescriptions */}
      {rejectedOrders.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-red-900">
            <WarningCircle size={20} weight="fill" className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-bold">
                Action Required: {rejectedOrders.length} order{rejectedOrders.length !== 1 ? "s" : ""} need a replacement prescription
              </div>
              <p className="text-xs text-red-800 mt-0.5">
                Our pharmacist requested a clearer copy before dispatch. Upload a replacement directly inside the order below.
              </p>
            </div>
          </div>
          <Button
            variant="dangerOutline"
            size="sm"
            onClick={() => setExpandedOrder(rejectedOrders[0].id)}
          >
            Review Order #{rejectedOrders[0].id.slice(0, 8).toUpperCase()}
          </Button>
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package size={28} weight="duotone" className="text-green-700" aria-hidden="true" />}
          title="No orders yet"
          description="Place an order to track your prescription verification and medicine delivery here."
          actionLabel="Browse Medicines"
          onAction={() => setPage("listing")}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const currentStep = getStepIndex(order.status);
            const isExpanded = expandedOrder === order.id;
            const orderDate = new Date(order.createdAt);
            const meta = STATUS_META[order.status] || STATUS_META.PENDING;
            const StatusIcon = meta.Icon;
            const rxMeta = RX_STATUS_META[order.rxStatus] || null;
            const canReupload =
              order.rxStatus === "REJECTED" &&
              order.status !== "CANCELLED" &&
              order.status !== "DELIVERED";
            const feedback = reuploadMsg[order.id];

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-xs"
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                  className="w-full px-4 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
                      <StatusIcon size={20} weight="duotone" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm sm:text-base font-bold text-slate-900">
                          Order #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                        {order.rxStatus && order.rxStatus !== "NOT_REQUIRED" && rxMeta && (
                          <Badge tone={rxMeta.tone}>{rxMeta.label}</Badge>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {orderDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                        {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? "s" : ""}
                        {order.deliveryEta ? ` · ${order.deliveryEta}` : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-14 sm:pl-0">
                    <div className="sm:text-right flex sm:block items-center gap-2.5 sm:space-y-1">
                      <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        ₹{order.totalAmount?.toLocaleString()}
                      </div>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <CaretDown
                      size={16}
                      weight="bold"
                      className={`text-slate-500 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/60 px-4 py-6 sm:px-6 space-y-6">
                    {/* Responsive Fulfillment Stepper (vertical on mobile, horizontal on sm+) */}
                    {order.status !== "CANCELLED" && (
                      <ol className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 px-1 sm:px-2">
                        {STATUS_STEPS.map((step, i) => {
                          const isCompleted = i <= currentStep;
                          return (
                            <li
                              key={step}
                              className={`flex sm:items-center ${i < STATUS_STEPS.length - 1 ? "sm:flex-1" : ""}`}
                            >
                              <div className="flex sm:flex-col items-center gap-2.5 sm:gap-1.5">
                                <div
                                  className={[
                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                                    isCompleted
                                      ? "border-green-700 bg-green-700 text-white"
                                      : "border-slate-300 bg-white text-slate-500",
                                  ].join(" ")}
                                >
                                  {isCompleted ? <Check size={14} weight="bold" aria-hidden="true" /> : i + 1}
                                </div>
                                <span
                                  className={[
                                    "text-xs sm:text-[11px] font-semibold sm:text-center",
                                    isCompleted ? "text-slate-900" : "text-slate-600",
                                  ].join(" ")}
                                >
                                  {STATUS_META[step].label}
                                </span>
                              </div>

                              {i < STATUS_STEPS.length - 1 && (
                                <div
                                  aria-hidden="true"
                                  className={[
                                    "hidden sm:block flex-1 h-0.5 mx-2 mb-5 rounded-full",
                                    i < currentStep ? "bg-green-700" : "bg-slate-200",
                                  ].join(" ")}
                                />
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    )}

                    {/* Pharmacist Rx Rejection & Replacement Upload */}
                    {order.rxStatus === "REJECTED" && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-3">
                        <div className="flex items-start gap-2.5 text-sm text-red-900">
                          <WarningCircle size={19} weight="fill" className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <div className="font-bold">Prescription Requires Attention</div>
                            <p className="text-xs text-red-800 mt-0.5">
                              {order.rxReviewNote ||
                                "Our pharmacist could not verify the uploaded prescription. Please upload a clearer image or PDF."}
                            </p>
                          </div>
                        </div>

                        {canReupload && (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                            <label
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  e.currentTarget.querySelector("input")?.click();
                                }
                              }}
                              className="flex-1 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 cursor-pointer hover:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-700 focus-within:ring-2 focus-within:ring-sky-700 min-h-[44px]"
                            >
                              <input
                                type="file"
                                accept="image/*,.pdf"
                                className="sr-only"
                                onChange={(e) =>
                                  setReuploadFiles((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.files[0],
                                  }))
                                }
                              />
                              <span className="inline-flex items-center gap-2 truncate">
                                <UploadSimple size={15} weight="bold" className="text-sky-700 shrink-0" aria-hidden="true" />
                                <span className="truncate">
                                  {reuploadFiles[order.id]?.name || "Select replacement prescription (JPG, PNG, PDF)"}
                                </span>
                              </span>
                              {reuploadFiles[order.id] && (
                                <button
                                  type="button"
                                  aria-label="Clear selected replacement file"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setReuploadFiles((prev) => ({ ...prev, [order.id]: null }));
                                  }}
                                  className="p-1 rounded text-slate-500 hover:text-red-700"
                                >
                                  <X size={14} weight="bold" aria-hidden="true" />
                                </button>
                              )}
                            </label>
                            <Button
                              variant="primary"
                              size="sm"
                              loading={reuploadingId === order.id}
                              disabled={!reuploadFiles[order.id]}
                              onClick={() => handleRxReupload(order.id)}
                            >
                              Submit New Rx
                            </Button>
                          </div>
                        )}
                      </div>
                    )}

                    {feedback && (
                      <div
                        role="alert"
                        className={[
                          "rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2",
                          feedback.type === "success"
                            ? "border-emerald-200 bg-emerald-50 text-green-800"
                            : "border-red-200 bg-red-50 text-red-700",
                        ].join(" ")}
                      >
                        {feedback.type === "success" ? (
                          <SealCheck size={16} weight="fill" aria-hidden="true" />
                        ) : (
                          <WarningCircle size={16} weight="fill" aria-hidden="true" />
                        )}
                        {feedback.text}
                      </div>
                    )}

                    {order.prescriptionUrl && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-sky-900">
                          <FileText size={16} weight="fill" className="text-sky-700" aria-hidden="true" />
                          Prescription attached
                          {rxMeta && <span className="text-slate-600 font-normal">({rxMeta.label})</span>}
                        </span>
                        <a
                          href={order.prescriptionUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-sky-700 underline hover:text-sky-900"
                        >
                          View Document
                        </a>
                      </div>
                    )}

                    {order.deliveryPincode && (
                      <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 flex items-center justify-between text-xs text-slate-600">
                        <span>
                          Delivery PIN: <strong className="font-mono text-slate-900">{order.deliveryPincode}</strong>
                        </span>
                        {order.deliveryEta && <span className="font-semibold text-green-700">{order.deliveryEta}</span>}
                      </div>
                    )}

                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
                        Items in this order
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                        {order.items?.map((item) => (
                          <div key={item.id} className="flex items-center gap-3.5 p-3.5">
                            <MedicineArt category={item.product?.category} name={item.product?.name} variant="thumb" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-bold text-slate-900 truncate">
                                {item.product?.name || "Product"}
                              </div>
                              <div className="font-mono text-xs text-slate-600 tabular-nums">
                                Qty: {item.quantity}
                              </div>
                            </div>
                            <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                              ₹{(item.priceAtTime * item.quantity).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-sm font-semibold text-slate-600">Total Paid</span>
                      <span className="font-mono text-lg font-bold text-green-700 tabular-nums">
                        ₹{order.totalAmount?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
