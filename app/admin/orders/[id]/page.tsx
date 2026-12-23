import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  User,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Info,
  Calendar,
  Eye,
  Phone,
  Store,
  Truck,
} from "lucide-react";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) redirect("/login");

  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: SAFE_USER_SELECT },
      merchantOrders: {
        include: {
          store: { select: { id: true, name: true, slug: true } },
          items: true,
        },
        orderBy: { createdAt: "asc" },
      },
      items: { include: { product: true } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) return notFound();

  const orderTotal =
    Number(order.totalAmount) > 0
      ? Number(order.totalAmount)
      : order.items.reduce(
          (sum, item) => sum + Number(item.price) * item.quantity,
          0
        );

  const totalPaid = order.payments
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const isPaid = totalPaid >= orderTotal && orderTotal > 0;

  return (
    <div className="space-y-8">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900 transition"
      >
        <ArrowLeft size={14} />
        Back to Orders
      </Link>

      {/* Top Header & Read-Only Monitoring Indicator */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Order {order.orderNumber}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-slate-500 mt-1 text-xs font-medium">
            <span className="bg-slate-200 px-2 py-0.5 rounded font-mono">
              ID: {order.id.slice(0, 8)}
            </span>
            <span>•</span>
            <Calendar size={13} />
            <span>{new Date(order.createdAt).toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Eye size={14} className="text-teal-700" />
            <span>Read-Only</span>
          </div>
          <Badge variant={statusBadgeVariant(order.status)}>
            {order.status.replaceAll("_", " ")}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Payment Summary Visual */}
          <div
            className={`rounded-3xl border p-7 text-white shadow-sm relative overflow-hidden ${
              isPaid ? "bg-slate-900 border-slate-800" : "bg-rose-700 border-rose-800"
            }`}
          >
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-5">
                <div>
                  <p className="text-xs font-bold uppercase opacity-75 tracking-widest mb-1">
                    Chapa Verified Total
                  </p>
                  <h2 className="text-4xl font-extrabold">
                    {formatCurrency(totalPaid, order.currency)}
                  </h2>
                </div>
                {isPaid ? (
                  <div className="bg-emerald-500/20 p-3 rounded-2xl">
                    <ShieldCheck size={28} className="text-emerald-400" />
                  </div>
                ) : (
                  <div className="bg-white/20 p-3 rounded-2xl">
                    <ShieldAlert size={28} className="text-white" />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10">
                  <p className="text-[10px] font-bold uppercase opacity-70">
                    Order Total
                  </p>
                  <p className="font-bold text-sm">
                    {formatCurrency(orderTotal, order.currency)}
                  </p>
                </div>
                <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10">
                  <p className="text-[10px] font-bold uppercase opacity-70">
                    Payment Status
                  </p>
                  <p className="font-bold text-sm uppercase">
                    {isPaid ? "Fully Paid" : "Unpaid / Pending"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Merchant Sub-Orders (Read-Only Monitoring) */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Store size={16} className="text-teal-700" />
                Merchant Sub-Orders ({order.merchantOrders.length})
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">
                Fulfilled by respective merchants
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {order.merchantOrders.map((mo) => (
                <div key={mo.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {mo.store.name}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {mo.orderNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusBadgeVariant(mo.status)}>
                        {mo.status}
                      </Badge>
                      <span className="font-extrabold text-sm text-slate-900">
                        {formatCurrency(Number(mo.totalAmount), order.currency)}
                      </span>
                    </div>
                  </div>

                  {mo.trackingNumber && (
                    <p className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Truck size={13} className="text-teal-700" />
                      Tracking: <span className="font-mono">{mo.trackingNumber}</span>
                    </p>
                  )}

                  {mo.rejectionReason && (
                    <p className="text-xs text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg">
                      Reason: {mo.rejectionReason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Purchased Items */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <ShoppingBag size={16} className="text-teal-700" />
                Purchased Items
              </h3>
            </div>
            <div className="divide-y divide-slate-100 px-6">
              {order.items.map((item) => (
                <div key={item.id} className="py-4 flex items-center gap-4">
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                    <Image
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-slate-900 text-sm truncate">
                      {item.productName || item.product.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {item.quantity} ×{" "}
                      {formatCurrency(Number(item.price), order.currency)} ·{" "}
                      {item.storeName}
                    </p>
                  </div>
                  <p className="font-extrabold text-slate-900 text-sm">
                    {formatCurrency(
                      Number(item.price) * item.quantity,
                      order.currency
                    )}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Chapa Logs */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <CreditCard size={16} className="text-teal-700" />
              Transaction Logs
            </h3>
            {order.payments.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">
                No payment records found.
              </p>
            ) : (
              <div className="space-y-3">
                {order.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-bold text-slate-900 truncate">
                        {p.txRef}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(p.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-extrabold text-slate-900">
                        {formatCurrency(Number(p.amount), p.currency)}
                      </span>
                      <Badge variant={statusBadgeVariant(p.status)}>
                        {p.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Customer Info Sidebar */}
        <aside className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <User size={16} className="text-teal-700" />
              Customer
            </h3>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Name
                </p>
                <p className="font-bold text-slate-900">
                  {[order.user.firstName, order.user.lastName]
                    .filter(Boolean)
                    .join(" ") || "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Email
                </p>
                <p className="font-medium text-slate-700 break-all">
                  {order.user.email}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Phone
                </p>
                {order.user.phoneNumber ? (
                  <a
                    href={`tel:${order.user.phoneNumber}`}
                    className="font-semibold text-teal-700 hover:underline inline-flex items-center gap-1.5"
                  >
                    <Phone size={13} />
                    {order.user.phoneNumber}
                  </a>
                ) : (
                  <p className="text-slate-400 text-xs">Not provided</p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-start gap-2.5 bg-slate-50 p-3.5 rounded-xl text-slate-600 text-xs leading-relaxed">
                <Info size={15} className="shrink-0 mt-0.5 text-teal-700" />
                <p>
                  Administrators have read-only access to order monitoring. Only
                  the merchant owning each sub-order can confirm, process, ship,
                  or deliver items.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
