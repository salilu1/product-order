import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireMerchant, isAuthError } from "@/lib/auth/rbac";

// GET merchant's OWN sub-orders only
export async function GET(req: Request) {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;
  if (!merchant.store) {
    return NextResponse.json({ data: [], meta: { total: 0, page: 1, lastPage: 1 } });
  }

  const url = new URL(req.url);
  const status = url.searchParams.get("status") || undefined;
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(url.searchParams.get("limit") || "20", 10) || 20)
  );
  const skip = (page - 1) * limit;

  const validStatuses = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "REJECTED",
  ];

  const where = {
    storeId: merchant.store.id,
    ...(status && validStatuses.includes(status)
      ? {
          status: status as
            | "PENDING"
            | "CONFIRMED"
            | "PROCESSING"
            | "SHIPPED"
            | "DELIVERED"
            | "CANCELLED"
            | "REJECTED",
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    prisma.merchantOrder.findMany({
      where,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            currency: true,
            shippingFullName: true,
            shippingPhone: true,
            shippingAddressLine1: true,
            shippingAddressLine2: true,
            shippingCity: true,
            shippingRegion: true,
            payments: {
              select: { status: true, verifiedAt: true },
              where: { status: "SUCCESS" },
            },
          },
        },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.merchantOrder.count({ where }),
  ]);

  return NextResponse.json({
    data: orders,
    meta: {
      total,
      page,
      lastPage: Math.max(1, Math.ceil(total / limit)),
    },
  });
}
