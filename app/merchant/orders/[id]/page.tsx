"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Package,
  MapPin,
  Phone,
  Truck,
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader, Skeleton } from "@/components/ui/Feedback";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

type MerchantOrderDetail = {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string | number;
  commissionAmount: string | number;
  totalAmount: string | number;
  trackingNumber: string | null;
  merchantNotes: string | null;
  rejectionReason: string | null;
  createdAt: string;
  order: {
    id: string;
    orderNumber: string;
    currency: string;
    status: string;
    shippingFullName: string | null;
    shippingPhone: string | null;
    shippingAddressLine1: string | null;
    shippingAddressLine2: string | null;
    shippingCity: string | null;
    shippingRegion: string | null;
    customerNotes: string | null;
    payments: { status: string; verifiedAt: string | null }[];
  };
  items: {
    id: string;
    productId: string;
    productName: string;
    productSku: string | null;
    productImageUrl: string | null;
    quantity: number;
    price: string | number;
    subtotal: string | number;
  }[];
};

const NEXT_ACTIONS: Record<string, { label: string; status: string; style: string }[]> = {
  PENDING: [
    { label: "Confirm Order", status: "CONFIRMED", style: "bg-slate-900 hover:bg-teal-700 text-white" },
    { label: "Start Processing", status: "PROCESSING", style: "bg-sky-600 hover:bg-sky-700 text-white" },
    { label: "Reject Order", status: "REJECTED", style: "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200" },
  ],
  CONFIRMED: [
    { label: "Start Processing", status: "PROCESSING", style: "bg-slate-900 hover:bg-teal-700 text-white" },
    { label: "Mark Shipped", status: "SHIPPED", style: "bg-sky-600 hover:bg-sky-700 text-white" },
    { label: "Cancel Sub-Order", status: "CANCELLED", style: "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200" },
  ],
  PROCESSING: [
    { label: "Mark Shipped", status: "SHIPPED", style: "bg-slate-900 hover:bg-teal-700 text-white" },
    { label: "Cancel Sub-Order", status: "CANCELLED", style: "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200" },
  ],
  SHIPPED: [
    { label: "Mark Delivered", status: "DELIVERED", style: "bg-emerald-600 hover:bg-emerald-700 text-white" },
  ],
  DELIVERED: [],
  CANCELLED: [],
  REJECTED: [],
};

export default function MerchantOrderDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { success, error: showError } = useToast();

  const [order, setOrder] = useState<MerchantOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [trackingNumber, setTrackingNumber] = useState("");
  const [merchantNotes, setMerchantNotes] = useState("");

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetStatus, setRejectTargetStatus] = useState<"REJECTED" | "CANCELLED">("REJECTED");
  const [rejectionReason, setRejectionReason] = useState("");

  const loadOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/merchant/orders/${id}`);
      if (!res.ok) throw new Error("Order not found");
      const data = (await res.json()) as MerchantOrderDetail;
      setOrder(data);
      setTrackingNumber(data.trackingNumber || "");
      setMerchantNotes(data.merchantNotes || "");
    } catch {
      showError("Unable to load order details");
    } finally {
      setLoading(false);
    }
  }, [id, showError]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  async function transitionStatus(nextStatus: string, reason?: string) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/merchant/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          trackingNumber: trackingNumber.trim() || undefined,
          merchantNotes: merchantNotes.trim() || undefined,
          rejectionReason: reason || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Status update failed");

      success(`Order updated to ${nextStatus}`);
      setRejectModalOpen(false);
      setRejectionReason("");
      await loadOrder();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <p className="font-bold text-slate-900">Order not found.</p>
      </div>
    );
  }

  const isPaid = order.order.payments.length > 0;
  const actions = NEXT_ACTIONS[order.status] ?? [];

  return (
    <div className="space-y-6 max-w-5xl">
      <Link
        href="/merchant/orders"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> Back to Store Orders
      </Link>

      <PageHeader
        eyebrow={`Parent Order ${order.order.orderNumber}`}
        title={order.orderNumber}
        description={`Placed on ${new Date(order.createdAt).toLocaleString()}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={isPaid ? "success" : "warning"}>
              {isPaid ? "Payment Verified" : "Awaiting Payment"}
            </Badge>
            <Badge variant={statusBadgeVariant(order.status)}>
              {order.status}
            </Badge>
          </div>
        }
      />

      {!isPaid && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Payment has not been verified yet. Fulfillment actions are locked until
            Chapa confirms payment.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Items & Fulfillment Controls */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-teal-700" />
              Order Items
            </h2>

            <div className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                    {item.productImageUrl && (
                      <Image
                        src={item.productImageUrl}
                        alt={item.productName}
                        fill
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.quantity} × {formatCurrency(Number(item.price), order.order.currency)}
                      {item.productSku ? ` · SKU: ${item.productSku}` : ""}
                    </p>
                  </div>
                  <p className="font-extrabold text-slate-900">
                    {formatCurrency(Number(item.subtotal), order.order.currency)}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-600">
                Sub-Order Total
              </span>
              <span className="text-xl font-extrabold text-slate-900">
                {formatCurrency(Number(order.totalAmount), order.order.currency)}
              </span>
            </div>
          </section>

          {actions.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-teal-700" />
                Fulfillment Controls
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="trackingNumber" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Tracking / Courier Reference
                  </label>
                  <input
                    id="trackingNumber"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. DHL-ET-98231"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="merchantNotes" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Merchant Notes
                  </label>
                  <input
                    id="merchantNotes"
                    value={merchantNotes}
                    onChange={(e) => setMerchantNotes(e.target.value)}
                    placeholder="Internal or customer note..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {actions.map((act) => {
                  const isNegative = act.status === "REJECTED" || act.status === "CANCELLED";
                  const disabled = updating || (!isPaid && !isNegative);
                  return (
                    <button
                      key={act.status}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (isNegative) {
                          setRejectTargetStatus(act.status as "REJECTED" | "CANCELLED");
                          setRejectModalOpen(true);
                        } else {
                          void transitionStatus(act.status);
                        }
                      }}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition disabled:opacity-40 ${act.style}`}
                    >
                      {updating ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : isNegative ? (
                        <XCircle size={14} />
                      ) : (
                        <CheckCircle2 size={14} />
                      )}
                      {act.label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right: Delivery Details */}
        <aside className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-700" />
              Delivery Information
            </h2>

            <div className="space-y-2 text-sm text-slate-600">
              <p className="font-bold text-slate-900">
                {order.order.shippingFullName || "Not provided"}
              </p>
              {order.order.shippingPhone && (
                <p className="flex items-center gap-1.5 text-teal-700 font-semibold">
                  <Phone size={13} />
                  {order.order.shippingPhone}
                </p>
              )}
              <p>{order.order.shippingAddressLine1 || "No street address"}</p>
              {order.order.shippingAddressLine2 && (
                <p>{order.order.shippingAddressLine2}</p>
              )}
              <p>
                {[order.order.shippingCity, order.order.shippingRegion]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </p>
            </div>

            {order.order.customerNotes && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Customer Note
                </p>
                <p className="text-xs text-slate-600">{order.order.customerNotes}</p>
              </div>
            )}

            {order.rejectionReason && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-500 mb-1">
                  Cancellation / Rejection Reason
                </p>
                <p className="text-xs text-rose-700">{order.rejectionReason}</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      <Modal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={rejectTargetStatus === "REJECTED" ? "Reject Order" : "Cancel Sub-Order"}
        description="Provide a reason so the customer and administrator know why this sub-order could not be fulfilled."
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="e.g. Item damaged in warehouse..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 outline-none text-sm resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!rejectionReason.trim() || updating}
              onClick={() => void transitionStatus(rejectTargetStatus, rejectionReason.trim())}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50"
            >
              {updating && <Loader2 className="w-4 h-4 animate-spin" />}
              Confirm
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
