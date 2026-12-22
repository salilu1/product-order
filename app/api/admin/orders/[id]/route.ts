import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError } from "@/lib/auth/rbac";
import { parentOrderStatusSchema } from "@/lib/validators/order";

type RouteProps = { params: Promise<{ id: string }> };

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
        merchantOrders: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            store: { select: { id: true, name: true } },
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

export async function PUT(req: Request, { params }: RouteProps) {
  const auth = await requireAdmin();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  try {
    const body = await req.json();
    const { status, cancellationReason } = parentOrderStatusSchema.parse(body);

    const existing = await prisma.order.findUnique({
      where: { id },
      include: {
        payments: { where: { status: "SUCCESS" }, select: { id: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Server-side payment gate: allow CANCELLED/FAILED on unpaid orders,
    // block fulfillment statuses until Chapa confirms payment.
    const isPaid = existing.payments.length > 0;
    const paidOnlyStatuses = [
      "CONFIRMED",
      "PROCESSING",
      "PARTIALLY_SHIPPED",
      "SHIPPED",
      "PARTIALLY_DELIVERED",
      "DELIVERED",
      "COMPLETED",
    ];
    if (paidOnlyStatuses.includes(status) && !isPaid) {
      return NextResponse.json(
        { error: "Cannot move an unpaid order into fulfillment" },
        { status: 400 }
      );
    }

    const order = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: {
          status,
          ...(cancellationReason && { cancellationReason }),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          action: `ADMIN_ORDER_STATUS_${status}`,
          entityType: "order",
          entityId: id,
          metadata: { previousStatus: existing.status, nextStatus: status },
        },
      });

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
    console.error("ADMIN UPDATE ORDER ERROR:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
