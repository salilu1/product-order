import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";

export async function GET() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const orders = await prisma.order.findMany({
    include: {
      user: { select: SAFE_USER_SELECT },
      merchantOrders: {
        include: {
          store: { select: { id: true, name: true, slug: true } },
        },
      },
      items: {
        include: {
          product: {
            select: { name: true },
          },
        },
      },
      payments: {
        select: { id: true, status: true, amount: true, currency: true, txRef: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(orders);
}
