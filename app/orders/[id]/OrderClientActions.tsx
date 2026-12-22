"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { XCircle, CreditCard, Loader2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export default function OrderClientActions({
  orderId,
  currentStatus,
  isOwner,
  isPaid,
}: {
  orderId: string;
  currentStatus: string;
  isOwner: boolean;
  isPaid: boolean;
}) {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  async function handleCancelOrder() {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Cancellation failed");

      success("Order cancelled");
      setCancelOpen(false);
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Cancellation failed");
    } finally {
      setLoading(false);
    }
  }

  async function handlePayNow() {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/chapa/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.checkoutUrl) {
        throw new Error(data?.error || "Unable to initialize Chapa payment");
      }
      window.location.href = data.checkoutUrl;
    } catch (err) {
      showError(err instanceof Error ? err.message : "Payment failed");
      setLoading(false);
    }
  }

  if (!isOwner) return null;

  const canPay =
    !isPaid && currentStatus !== "CANCELLED" && currentStatus !== "REFUNDED";
  const canCancel = currentStatus === "PENDING";

  if (!canPay && !canCancel) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600 font-medium">
        {canPay
          ? "Complete your payment via Chapa to start merchant fulfillment."
          : "Need to cancel this pending order?"}
      </p>

      <div className="flex flex-wrap gap-2.5">
        {canPay && (
          <button
            type="button"
            disabled={loading}
            onClick={handlePayNow}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-xs font-bold transition disabled:opacity-50"
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <CreditCard size={14} />
            )}
            Pay with Chapa
          </button>
        )}

        {canCancel && (
          <button
            type="button"
            disabled={loading}
            onClick={() => setCancelOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition disabled:opacity-50"
          >
            <XCircle size={14} />
            Cancel Order
          </button>
        )}
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelOrder}
        loading={loading}
        destructive
        title="Cancel Pending Order"
        description="Are you sure you want to cancel this order? Pending merchant sub-orders will be cancelled as well."
        confirmLabel="Cancel Order"
      />
    </div>
  );
}
