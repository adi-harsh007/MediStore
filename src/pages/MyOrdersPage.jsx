import React, { useState, useEffect } from "react";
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
} from "@phosphor-icons/react";
import { API } from "../utils/theme";
import MedicineArt from "../components/MedicineArt";
import Badge from "../components/ui/Badge";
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

export default function MyOrdersPage({ setPage }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setPage("auth");
      return;
    }
    fetch(`${API}/api/orders/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        setOrders(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [setPage]);

  const getStepIndex = (status) => {
    if (status === "PROCESSING") return 0;
    return STATUS_STEPS.indexOf(status);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center space-y-3">
        <CircleNotch size={34} weight="bold" className="mx-auto animate-spin text-green-700" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">Loading your orders...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="font-mono text-xs font-bold uppercase tracking-wider text-green-700 mb-1">
          Order Tracking
        </div>
        <h1 className="font-heading text-3xl font-bold text-slate-900">My Orders</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track prescription fulfillment, verification, and delivery status
        </p>
      </div>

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

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-xs"
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                  className="w-full px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
                      <StatusIcon size={20} weight="duotone" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-sm sm:text-base font-bold text-slate-900">
                        Order #{order.id.slice(0, 8).toUpperCase()}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {orderDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                        {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? "s" : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right space-y-1">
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
                      className={`text-slate-400 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/60 px-5 py-6 sm:px-6 space-y-6">
                    {/* Fulfillment Stepper */}
                    {order.status !== "CANCELLED" && (
                      <div className="flex items-center justify-between px-2">
                        {STATUS_STEPS.map((step, i) => {
                          const isCompleted = i <= currentStep;
                          return (
                            <div
                              key={step}
                              className={`flex items-center ${i < STATUS_STEPS.length - 1 ? "flex-1" : ""}`}
                            >
                              <div className="flex flex-col items-center gap-1.5">
                                <div
                                  className={[
                                    "flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                                    isCompleted
                                      ? "border-green-700 bg-green-700 text-white"
                                      : "border-slate-300 bg-white text-slate-400",
                                  ].join(" ")}
                                >
                                  {isCompleted ? <Check size={14} weight="bold" aria-hidden="true" /> : i + 1}
                                </div>
                                <span
                                  className={[
                                    "text-[11px] font-semibold whitespace-nowrap",
                                    isCompleted ? "text-slate-900" : "text-slate-500",
                                  ].join(" ")}
                                >
                                  {STATUS_META[step].label}
                                </span>
                              </div>

                              {i < STATUS_STEPS.length - 1 && (
                                <div
                                  className={[
                                    "flex-1 h-0.5 mx-2 mb-5 rounded-full",
                                    i < currentStep ? "bg-green-700" : "bg-slate-200",
                                  ].join(" ")}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Prescription Document Link if Attached */}
                    {order.prescriptionUrl && (
                      <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-sky-900">
                          <FileText size={16} weight="fill" className="text-sky-700" aria-hidden="true" />
                          Prescription attached to this order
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

                    {/* Order Line Items */}
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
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
                              <div className="font-mono text-xs text-slate-500 tabular-nums">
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
