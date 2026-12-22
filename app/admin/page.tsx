import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";
import { formatCurrency } from "@/lib/format";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/Feedback";
import {
  Users,
  Store,
  ShieldAlert,
  Package,
  ShoppingCart,
  CreditCard,
  AlertTriangle,
  ArrowRight,
  Clock,
} from "lucide-react";

export default async function AdminHome() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) redirect("/login");

  const [
    customerCount,
    merchantCount,
    pendingMerchantsCount,
    activeStoresCount,
    productCount,
    orderCount,
    paidSalesAgg,
    paymentGroups,
    recentOrders,
    recentMerchants,
    activeProductsForStock,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.merchantProfile.count(),
    prisma.merchantProfile.count({ where: { status: "PENDING" } }),
    prisma.store.count({
      where: { status: "ACTIVE", merchantProfile: { status: "APPROVED" } },
    }),
    prisma.product.count({ where: { status: { not: "ARCHIVED" } } }),
    prisma.order.count(),
    prisma.payment.aggregate({
      where: { status: "SUCCESS" },
      _sum: { amount: true },
    }),
    prisma.payment.groupBy({
      by: ["status"],
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true } },
        merchantOrders: { select: { id: true } },
        payments: {
          where: { status: "SUCCESS" },
          select: { id: true },
        },
      },
    }),
    prisma.merchantProfile.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true } },
        store: { select: { name: true } },
      },
    }),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, stock: true, lowStockThreshold: true },
    }),
  ]);

  const totalSales = Number(paidSalesAgg._sum.amount ?? 0);
  const lowStockCount = activeProductsForStock.filter(
    (p) => p.stock <= p.lowStockThreshold
  ).length;
  const failedPaymentsCount =
    paymentGroups.find((g) => g.status === "FAILED")?._count._all ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Marketplace Administration"
        title="Marketplace Overview"
        description="Live operational metrics across customers, merchants, orders, and Chapa payments."
        actions={
          <Link
            href="/admin/merchants"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition"
          >
            Review Merchants ({pendingMerchantsCount})
          </Link>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Paid Sales (ETB)
            </span>
            <CreditCard className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {formatCurrency(totalSales)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {orderCount} total parent order(s)
          </p>
        </div>

        <Link
          href="/admin/merchants"
          className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-300 transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Merchants & Stores
            </span>
            <Store className="w-4 h-4 text-teal-700" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {activeStoresCount} Active
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {merchantCount} total · {pendingMerchantsCount} pending approval
          </p>
        </Link>

        <Link
          href="/admin/users"
          className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-300 transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Customers
            </span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {customerCount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Registered buyer accounts
          </p>
        </Link>

        <Link
          href="/admin/products"
          className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-300 transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Marketplace Catalog
            </span>
            <Package className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {productCount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {lowStockCount} active item(s) low on stock
          </p>
        </Link>
      </div>

      {/* Operational Alerts + Payment Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert size={16} className="text-amber-600" />
            Operational Alerts
          </h2>

          <div className="space-y-2.5 text-sm">
            <Link
              href="/admin/merchants"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition"
            >
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <Clock size={15} className="text-amber-600" />
                Pending Merchant Approvals
              </span>
              <Badge variant={pendingMerchantsCount > 0 ? "warning" : "neutral"}>
                {pendingMerchantsCount}
              </Badge>
            </Link>

            <Link
              href="/admin/orders"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition"
            >
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <AlertTriangle size={15} className="text-rose-600" />
                Failed Payments
              </span>
              <Badge variant={failedPaymentsCount > 0 ? "danger" : "neutral"}>
                {failedPaymentsCount}
              </Badge>
            </Link>

            <Link
              href="/admin/products"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition"
            >
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <Package size={15} className="text-amber-600" />
                Low Stock Products
              </span>
              <Badge variant={lowStockCount > 0 ? "warning" : "neutral"}>
                {lowStockCount}
              </Badge>
            </Link>
          </div>
        </section>

        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Payment Status Summary
          </h2>

          {paymentGroups.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No payment transactions recorded yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {paymentGroups.map((pg) => (
                <div
                  key={pg.status}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                >
                  <Badge variant={statusBadgeVariant(pg.status)}>
                    {pg.status}
                  </Badge>
                  <p className="text-xl font-extrabold text-slate-900 pt-1">
                    {pg._count._all}
                  </p>
                  <p className="text-xs text-slate-500 font-medium">
                    {formatCurrency(Number(pg._sum.amount ?? 0))}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Orders & Recent Merchant Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShoppingCart size={16} className="text-teal-700" />
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              All Orders <ArrowRight size={13} />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No orders placed yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentOrders.map((ord) => (
                <Link
                  key={ord.id}
                  href={`/admin/orders/${ord.id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 -mx-2 px-2 rounded-xl transition"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-sm text-slate-900">
                      {ord.orderNumber}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {ord.user.email} · {ord.merchantOrders.length} store(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={statusBadgeVariant(ord.status)}>
                      {ord.status}
                    </Badge>
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatCurrency(Number(ord.totalAmount), ord.currency)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Store size={16} className="text-teal-700" />
              Recent Merchant Applications
            </h2>
            <Link
              href="/admin/merchants"
              className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight size={13} />
            </Link>
          </div>

          {recentMerchants.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No merchant applications yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentMerchants.map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">
                      {m.store?.name || m.businessName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {m.user.email}
                    </p>
                  </div>
                  <Badge variant={statusBadgeVariant(m.status)}>
                    {m.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
