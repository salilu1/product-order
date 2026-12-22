import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, isAuthError, SAFE_USER_SELECT } from "@/lib/auth/rbac";
import { parentOrderStatusSchema } from "@/lib/validators/order";

type RouteProps = { params: Promise<{ id: string }> };

// GET single order (owner CUSTOMER or ADMIN)
export async function GET(_: Request, { params }: RouteProps) {
  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: SAFE_USER_SELECT },
      merchantOrders: {
        include: {
          store: { select: { id: true, name: true, slug: true, logoUrl: true } },
          items: true,
        },
      },
      items: {
        include: {
          product: { select: { id: true, name: true, imageUrl: true } },
        },
      },
      payments: {
        select: {
          id: true,
          txRef: true,
          amount: true,
          currency: true,
          status: true,
          failureReason: true,
          verifiedAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (auth.user.role !== "ADMIN" && order.userId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(order);
}

// PUT update order status (ADMIN or owner cancelling PENDING order)
export async function PUT(req: Request, { params }: RouteProps) {
  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  try {
    const body = await req.json();
    const { status, cancellationReason } = parentOrderStatusSchema.parse(body);

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (auth.user.role !== "ADMIN") {
      if (existing.userId !== auth.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (status !== "CANCELLED" || existing.status !== "PENDING") {
        return NextResponse.json(
          { error: "Only pending orders can be cancelled" },
          { status: 400 }
        );
      }
    }

    const order = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: {
          status,
          ...(cancellationReason && { cancellationReason }),
        },
        include: {
          user: { select: SAFE_USER_SELECT },
          merchantOrders: {
            include: {
              store: { select: { id: true, name: true, slug: true } },
            },
          },
          items: { include: { product: { select: { id: true, name: true, imageUrl: true } } } },
        },
      });

      if (status === "CANCELLED") {
        await tx.merchantOrder.updateMany({
          where: { orderId: id, status: { in: ["PENDING", "CONFIRMED"] } },
          data: { status: "CANCELLED", cancelledAt: new Date() },
        });
      }

      return updated;
    });

    return NextResponse.json(order);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid status" },
        { status: 400 }
      );
    }
    console.error("Order Update Error:", err);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
