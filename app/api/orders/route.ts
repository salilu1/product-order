import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import {
  requireAuth,
  requireCustomer,
  isAuthError,
  SAFE_USER_SELECT,
} from "@/lib/auth/rbac";
import { createOrderSchema, parentOrderStatusSchema } from "@/lib/validators/order";
import { createMultiVendorOrder } from "@/lib/services/order.service";

// CREATE multi-vendor parent order + merchant sub-orders (CUSTOMER ONLY)
export async function POST(req: Request) {
  const auth = await requireCustomer();
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const parsed = createOrderSchema.parse(body);

    const order = await createMultiVendorOrder({
      userId: auth.user.id,
      items: parsed.items,
      addressId: parsed.addressId,
      shipping: parsed.shipping,
      customerNotes: parsed.customerNotes,
    });

    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid order data" },
        { status: 400 }
      );
    }
    console.error("ORDER CREATE ERROR:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order creation failed" },
      { status: 400 }
    );
  }
}

// GET ORDERS — CUSTOMER: own orders; ADMIN: all orders (never exposes password hashes)
export async function GET() {
  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  const isAdmin = auth.user.role === "ADMIN";

  const orders = await prisma.order.findMany({
    where: isAdmin ? {} : { userId: auth.user.id },
    include: {
      merchantOrders: {
        include: {
          store: { select: { id: true, name: true, slug: true, logoUrl: true } },
          items: true,
        },
        orderBy: { createdAt: "asc" },
      },
      items: {
        include: {
          product: {
            select: { id: true, name: true, imageUrl: true, slug: true },
          },
        },
      },
      payments: {
        select: {
          id: true,
          txRef: true,
          amount: true,
          currency: true,
          status: true,
          checkoutUrl: true,
          verifiedAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
      ...(isAdmin && { user: { select: SAFE_USER_SELECT } }),
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(orders);
}

// UPDATE PARENT ORDER STATUS — Admin or customer cancel pending order
export async function PUT(req: Request) {
  const auth = await requireAuth(["CUSTOMER", "ADMIN"]);
  if (isAuthError(auth)) return auth;

  try {
    const body = await req.json();
    const { orderId } = body as { orderId?: string };
    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const { status, cancellationReason } = parentOrderStatusSchema.parse(body);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { merchantOrders: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (auth.user.role !== "ADMIN") {
      if (order.userId !== auth.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (status !== "CANCELLED" || order.status !== "PENDING") {
        return NextResponse.json(
          { error: "Only pending orders can be cancelled by customers" },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const parent = await tx.order.update({
        where: { id: orderId },
        data: {
          status,
          ...(cancellationReason && { cancellationReason }),
        },
      });

      if (status === "CANCELLED") {
        await tx.merchantOrder.updateMany({
          where: {
            orderId,
            status: { in: ["PENDING", "CONFIRMED"] },
          },
          data: { status: "CANCELLED", cancelledAt: new Date() },
        });
      }

      return parent;
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid status update" },
        { status: 400 }
      );
    }
    console.error("ORDER UPDATE ERROR:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
