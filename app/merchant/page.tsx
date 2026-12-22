import { redirect } from "next/navigation";
import Link from "next/link";
import { requireMerchant, isAuthError } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader, EmptyState } from "@/components/ui/Feedback";
import {
  Store,
  Package,
  ShoppingBag,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Plus,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default async function MerchantHomePage() {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) redirect("/login");

  const fullProfile = await prisma.merchantProfile.findUnique({
    where: { id: merchant.merchantProfile.id },
    include: { store: true },
  });

  if (!fullProfile) redirect("/login");

  const { store } = fullProfile;

  // Application status screen for PENDING / REJECTED / SUSPENDED merchants
  if (!store || fullProfile.status !== "APPROVED") {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              {fullProfile.status === "PENDING" ? (
                <Clock className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-rose-600" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  {fullProfile.status === "PENDING"
                    ? "Application Under Review"
                    : `Merchant Account ${fullProfile.status}`}
                </h1>
                <Badge variant={statusBadgeVariant(fullProfile.status)}>
                  {fullProfile.status}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                Business: <span className="font-semibold text-slate-700">{fullProfile.businessName}</span>
                {store ? ` · Store: ${store.name}` : ""}
              </p>
            </div>
          </div>

          {fullProfile.status === "PENDING" && (
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-sm text-amber-900">
              An administrator is reviewing your merchant application. Once approved, your
              store will become active and you can publish products and receive orders.
            </div>
          )}

          {(fullProfile.status === "REJECTED" || fullProfile.status === "SUSPENDED") && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-900 space-y-1">
              <p className="font-bold">
                {fullProfile.status === "REJECTED" ? "Rejection Reason" : "Suspension Notice"}
              </p>
              <p>
                {fullProfile.rejectionReason ||
                  "Please contact marketplace support for details regarding your store status."}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/merchant/store"
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              View Store Details
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-teal-700 transition"
            >
              Browse Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [productCount, activeProducts, subOrders] = await Promise.all([
    prisma.product.count({
      where: { storeId: store.id, status: { not: "ARCHIVED" } },
    }),
    prisma.product.findMany({
      where: { storeId: store.id, status: "ACTIVE" },
      select: { id: true, name: true, stock: true, lowStockThreshold: true },
    }),
    prisma.merchantOrder.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          select: {
            orderNumber: true,
            payments: { where: { status: "SUCCESS" }, select: { id: true } },
          },
        },
        items: { select: { id: true, quantity: true } },
      },
    }),
  ]);

  const lowStockItems = activeProducts.filter(
    (p) => p.stock <= p.lowStockThreshold
  );

  let paidRevenue = 0;
  let pendingOrders = 0;
  let processingOrders = 0;
  let deliveredOrders = 0;

  for (const mo of subOrders) {
    const isPaid = mo.order.payments.length > 0;
    if (isPaid && mo.status !== "CANCELLED" && mo.status !== "REJECTED") {
      paidRevenue += Number(mo.totalAmount);
    }
    if (mo.status === "PENDING") pendingOrders++;
    if (mo.status === "CONFIRMED" || mo.status === "PROCESSING" || mo.status === "SHIPPED") {
      processingOrders++;
    }
    if (mo.status === "DELIVERED") deliveredOrders++;
  }

  const recentOrders = subOrders.slice(0, 8);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Merchant Overview"
        title={store.name}
        description={`${fullProfile.businessName} · Store status: ${store.status}`}
        actions={
          <Link
            href="/merchant/products/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
          >
            <Plus size={16} />
            New Product
          </Link>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Paid Sales
            </span>
            <Store className="w-4 h-4 text-teal-700" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {formatCurrency(paidRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {deliveredOrders} delivered orders
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Orders
            </span>
            <ShoppingBag className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{subOrders.length}</p>
          <p className="text-xs text-slate-500 mt-1">
            {pendingOrders} pending · {processingOrders} in progress
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Catalog
            </span>
            <Package className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{productCount}</p>
          <p className="text-xs text-slate-500 mt-1">
            {activeProducts.length} live on marketplace
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Low Stock Alerts
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${lowStockItems.length > 0 ? "text-amber-600" : "text-emerald-600"}`}
            />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {lowStockItems.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {lowStockItems.length > 0
              ? "Items at or below threshold"
              : "All inventory healthy"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Merchant Orders */}
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Recent Store Orders
            </h2>
            <Link
              href="/merchant/orders"
              className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="w-5 h-5" />}
              title="No orders yet"
              description="Orders containing your products will appear here as soon as customers check out."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4">Sub-Order</th>
                    <th className="py-2.5 pr-4">Items</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Total</th>
                    <th className="py-2.5 text-right">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((mo) => (
                    <tr key={mo.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4">
                        <Link
                          href={`/merchant/orders/${mo.id}`}
                          className="font-mono font-bold text-slate-900 hover:text-teal-700"
                        >
                          {mo.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {mo.items.reduce((s, i) => s + i.quantity, 0)} unit(s)
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusBadgeVariant(mo.status)}>
                          {mo.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        {formatCurrency(Number(mo.totalAmount))}
                      </td>
                      <td className="py-3 text-right">
                        <Badge
                          variant={
                            mo.order.payments.length > 0 ? "success" : "warning"
                          }
                        >
                          {mo.order.payments.length > 0 ? "Paid" : "Unpaid"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Panel */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Inventory Alerts
            </h2>
            <Link
              href="/merchant/products"
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              Manage
            </Link>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                Stock levels look good
              </p>
              <p className="text-xs text-slate-500">
                No active products are below their low-stock threshold.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStockItems.slice(0, 6).map((item) => (
                <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <Link
                    href={`/merchant/products/${item.id}`}
                    className="text-sm font-semibold text-slate-800 hover:text-teal-700 truncate"
                  >
                    {item.name}
                  </Link>
                  <Badge variant={item.stock === 0 ? "danger" : "warning"}>
                    {item.stock} left
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
