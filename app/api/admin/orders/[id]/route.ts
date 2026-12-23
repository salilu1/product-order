import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";

type RouteProps = { params: Promise<{ id: string }> };

// READ-ONLY: Admin can inspect any marketplace order & its merchant sub-orders
export async function GET(_: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        currency: true,
        totalAmount: true,
        merchantOrders: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            subtotal: true,
            totalAmount: true,
            trackingNumber: true,
            store: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("GET ADMIN ORDER ERROR:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

const READ_ONLY_ERROR = {
  error:
    "Administrators have read-only access to orders. Only the assigned merchant can process order fulfillment.",
};

// ADMIN order mutation is explicitly forbidden (403)
export async function PUT() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;
  return NextResponse.json(READ_ONLY_ERROR, { status: 403 });
}

export async function PATCH() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;
  return NextResponse.json(READ_ONLY_ERROR, { status: 403 });
}

export async function DELETE() {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;
  return NextResponse.json(READ_ONLY_ERROR, { status: 403 });
}
