import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireMerchant, isAuthError } from "@/lib/auth/rbac";
import { safeDecimal } from "@/lib/format";

// GET merchant-only analytics strictly scoped to authenticated merchant's store
export async function GET() {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;

  if (!merchant.store) {
    return NextResponse.json({
      totalSales: 0,
      totalOrders: 0,
      pendingOrders: 0,
      processingOrders: 0,
      deliveredOrders: 0,
      totalProducts: 0,
      lowStockProducts: 0,
      recentOrders: [],
    });
  }

  const storeId = merchant.store.id;

  const [
    merchantOrders,
    totalProducts,
    allStoreProducts,
    recentOrders,
  ] = await Promise.all([
    prisma.merchantOrder.findMany({
      where: { storeId },
      select: {
        status: true,
        totalAmount: true,
        order: {
          select: {
            payments: { where: { status: "SUCCESS" }, select: { id: true } },
          },
        },
      },
    }),
    prisma.product.count({ where: { storeId, status: { not: "ARCHIVED" } } }),
    prisma.product.findMany({
      where: { storeId, status: "ACTIVE" },
      select: { stock: true, lowStockThreshold: true },
    }),
    prisma.merchantOrder.findMany({
      where: { storeId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        createdAt: true,
        items: { select: { id: true, quantity: true, productName: true } },
      },
    }),
  ]);

  let totalSales = 0;
  let pendingOrders = 0;
  let processingOrders = 0;
  let deliveredOrders = 0;

  for (const mo of merchantOrders) {
    const isPaid = mo.order.payments.length > 0;
    if (isPaid && mo.status !== "CANCELLED" && mo.status !== "REJECTED") {
      totalSales += safeDecimal(mo.totalAmount);
    }
    if (mo.status === "PENDING") pendingOrders++;
    if (mo.status === "CONFIRMED" || mo.status === "PROCESSING" || mo.status === "SHIPPED") {
      processingOrders++;
    }
    if (mo.status === "DELIVERED") deliveredOrders++;
  }

  const lowStockProducts = allStoreProducts.filter(
    (p) => p.stock <= p.lowStockThreshold
  ).length;

  return NextResponse.json({
    totalSales: Number(totalSales.toFixed(2)),
    totalOrders: merchantOrders.length,
    pendingOrders,
    processingOrders,
    deliveredOrders,
    totalProducts,
    lowStockProducts,
    recentOrders,
  });
}
