import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCustomer, isAuthError } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { EmptyState, PageHeader } from "@/components/ui/Feedback";
import RetryPaymentButton from "@/app/components/RetryPaymentButton";
import { Package, ChevronRight, Calendar, Store, Receipt } from "lucide-react";

export default async function OrdersPage() {
  const auth = await requireCustomer();
  if (isAuthError(auth)) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { userId: auth.user.id },
    include: {
      merchantOrders: {
        include: {
          store: { select: { id: true, name: true, slug: true } },
          items: true,
        },
        orderBy: { createdAt: "asc" },
      },
      payments: {
        select: { id: true, status: true, amount: true },
        orderBy: { createdAt: "desc" },
      },
      items: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <PageHeader
        eyebrow="Purchase History"
        title="My Orders"
        description="Track overall order progress and per-merchant fulfillment statuses."
      />

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6" />}
          title="No orders yet"
          description="Your multi-vendor orders and Chapa payment receipts will appear here."
          action={
            <Link
              href="/"
              className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
            >
              Start Shopping
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const total =
              Number(order.totalAmount) > 0
                ? Number(order.totalAmount)
                : order.items.reduce(
                    (s, i) => s + Number(i.price) * i.quantity,
                    0
                  );
            const isPaid = order.payments.some((p) => p.status === "SUCCESS");
            const canRetryPayment =
              !isPaid &&
              order.status !== "CANCELLED" &&
              order.status !== "REFUNDED";

            return (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
              >
                {/* Parent Order Header */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                      <Receipt size={18} />
                    </div>
                    <div>
                      <p className="font-mono font-extrabold text-slate-900 text-sm">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                        <span>·</span>
                        <span>
                          {order.merchantOrders.length} merchant(s)
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge variant={isPaid ? "success" : "warning"}>
                      {isPaid ? "Paid" : "Unpaid"}
                    </Badge>
                    <Badge variant={statusBadgeVariant(order.status)}>
                      {order.status.replaceAll("_", " ")}
                    </Badge>
                    {canRetryPayment && <RetryPaymentButton orderId={order.id} />}
                    <span className="text-base font-extrabold text-slate-900 ml-1">
                      {formatCurrency(total, order.currency)}
                    </span>
                  </div>
                </div>

                {/* Per-Merchant Sub-Orders */}
                <div className="p-6 space-y-3">
                  {order.merchantOrders.map((mo) => (
                    <div
                      key={mo.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Store size={15} className="text-teal-700 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {mo.store.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {mo.items.reduce((s, i) => s + i.quantity, 0)} item(s) ·{" "}
                            {formatCurrency(Number(mo.totalAmount), order.currency)}
                          </p>
                        </div>
                      </div>
                      <Badge variant={statusBadgeVariant(mo.status)}>
                        {mo.status}
                      </Badge>
                    </div>
                  ))}

                  <div className="pt-2 flex justify-end">
                    <Link
                      href={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
                    >
                      View Full Tracking & Details <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
