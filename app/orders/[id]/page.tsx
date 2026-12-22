import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAuth, isAuthError } from "@/lib/auth/rbac";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/Feedback";
import OrderClientActions from "./OrderClientActions";
import {
  ArrowLeft,
  Store,
  MapPin,
  Phone,
  CreditCard,
  Truck,
} from "lucide-react";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function OrderDetailPage({ params }: Props) {
  const { id } = await params;

  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      merchantOrders: {
        include: {
          store: { select: { id: true, name: true, slug: true } },
          items: true,
        },
        orderBy: { createdAt: "asc" },
      },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) notFound();

  const isOwner = order.userId === auth.user.id;
  const isAdmin = auth.user.role === "ADMIN";
  if (!isOwner && !isAdmin) notFound();

  const totalPaid = order.payments
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const isPaid = totalPaid > 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <Link
        href="/orders"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> Back to My Orders
      </Link>

      <PageHeader
        eyebrow="Order Tracking"
        title={order.orderNumber}
        description={`Placed on ${new Date(order.createdAt).toLocaleString()}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={isPaid ? "success" : "warning"}>
              {isPaid ? "Paid" : "Unpaid"}
            </Badge>
            <Badge variant={statusBadgeVariant(order.status)}>
              {order.status.replaceAll("_", " ")}
            </Badge>
          </div>
        }
      />

      <OrderClientActions
        orderId={order.id}
        currentStatus={order.status}
        isOwner={isOwner}
        isPaid={isPaid}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Merchant Sub-Orders */}
        <div className="lg:col-span-2 space-y-5">
          {order.merchantOrders.map((mo) => (
            <section
              key={mo.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
            >
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store size={16} className="text-teal-700" />
                  <Link
                    href={`/stores/${mo.store.slug}`}
                    className="font-bold text-sm text-slate-900 hover:text-teal-700"
                  >
                    {mo.store.name}
                  </Link>
                  <span className="text-xs font-mono text-slate-400">
                    ({mo.orderNumber})
                  </span>
                </div>
                <Badge variant={statusBadgeVariant(mo.status)}>
                  {mo.status}
                </Badge>
              </div>

              <div className="divide-y divide-slate-100 px-5">
                {mo.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-4 flex items-center gap-4"
                  >
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                      {item.productImageUrl && (
                        <Image
                          src={item.productImageUrl}
                          alt={item.productName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/products/${item.productId}`}
                        className="font-bold text-sm text-slate-900 hover:text-teal-700 truncate block"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.quantity} ×{" "}
                        {formatCurrency(Number(item.price), order.currency)}
                      </p>
                    </div>
                    <span className="font-extrabold text-sm text-slate-900">
                      {formatCurrency(Number(item.subtotal), order.currency)}
                    </span>
                  </div>
                ))}
              </div>

              {(mo.trackingNumber || mo.rejectionReason || mo.merchantNotes) && (
                <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 space-y-1 text-xs">
                  {mo.trackingNumber && (
                    <p className="flex items-center gap-1.5 text-slate-700 font-semibold">
                      <Truck size={13} className="text-teal-700" />
                      Tracking: <span className="font-mono">{mo.trackingNumber}</span>
                    </p>
                  )}
                  {mo.merchantNotes && (
                    <p className="text-slate-600">Note: {mo.merchantNotes}</p>
                  )}
                  {mo.rejectionReason && (
                    <p className="text-rose-700 font-medium">
                      Reason: {mo.rejectionReason}
                    </p>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Sidebar: Payment & Delivery */}
        <aside className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard size={16} className="text-teal-700" />
              Payment Summary
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(Number(order.subtotal), order.currency)}</span>
              </div>
              {Number(order.discountTotal) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discounts</span>
                  <span>
                    -{formatCurrency(Number(order.discountTotal), order.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                <span>Order Total</span>
                <span>
                  {formatCurrency(Number(order.totalAmount), order.currency)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Total Paid</span>
                <span className="font-bold text-emerald-700">
                  {formatCurrency(totalPaid, order.currency)}
                </span>
              </div>
            </div>

            {order.payments.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Transactions
                </p>
                {order.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg"
                  >
                    <span className="font-mono text-slate-600 truncate max-w-[140px]">
                      {p.txRef}
                    </span>
                    <Badge variant={statusBadgeVariant(p.status)}>
                      {p.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin size={16} className="text-teal-700" />
              Delivery Address
            </h2>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-bold text-sm text-slate-900">
                {order.shippingFullName || "Not provided"}
              </p>
              {order.shippingPhone && (
                <p className="flex items-center gap-1 text-teal-700 font-semibold">
                  <Phone size={12} /> {order.shippingPhone}
                </p>
              )}
              <p>{order.shippingAddressLine1 || "—"}</p>
              {order.shippingCity && <p>{order.shippingCity}</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
