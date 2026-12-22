"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ShoppingBag, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";

type MerchantOrderRow = {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: string | number;
  createdAt: string;
  order: {
    id: string;
    orderNumber: string;
    currency: string;
    shippingFullName: string | null;
    shippingCity: string | null;
    payments: { status: string }[];
  };
  items: { id: string; quantity: number; productName: string }[];
};

const STATUS_TABS = [
  "",
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REJECTED",
] as const;

export default function MerchantOrdersPage() {
  const { error: showError } = useToast();

  const [orders, setOrders] = useState<MerchantOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "15");
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/merchant/orders?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load orders");
      const data = await res.json();
      setOrders(data.data ?? []);
      setLastPage(data.meta?.lastPage ?? 1);
      setTotal(data.meta?.total ?? 0);
    } catch {
      showError("Unable to load store orders");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, showError]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fulfillment"
        title="Store Orders"
        description={`${total} order(s) assigned to your store`}
      />

      {/* Status Tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab || "ALL"}
            type="button"
            onClick={() => {
              setPage(1);
              setStatusFilter(tab);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              statusFilter === tab
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab || "ALL"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="No orders found"
          description="Customer orders for your products will appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Sub-Order</th>
                  <th className="px-5 py-3.5">Customer / City</th>
                  <th className="px-5 py-3.5">Items</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Fulfillment</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((mo) => {
                  const isPaid = mo.order.payments.length > 0;
                  const qty = mo.items.reduce((s, i) => s + i.quantity, 0);
                  return (
                    <tr key={mo.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-mono font-bold text-slate-900">
                          {mo.orderNumber}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {new Date(mo.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-800">
                          {mo.order.shippingFullName || "Customer"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {mo.order.shippingCity || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {qty} unit(s)
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {formatCurrency(Number(mo.totalAmount), mo.order.currency || "ETB")}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={isPaid ? "success" : "warning"}>
                          {isPaid ? "Paid" : "Unpaid"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={statusBadgeVariant(mo.status)}>
                          {mo.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/merchant/orders/${mo.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
                        >
                          Manage <ArrowRight size={14} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {lastPage > 1 && (
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {page} of {lastPage}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={page >= lastPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
