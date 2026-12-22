import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireMerchant, isAuthError } from "@/lib/auth/rbac";
import { merchantOrderUpdateSchema } from "@/lib/validators/order";
import { updateMerchantOrderStatus } from "@/lib/services/order.service";

type RouteProps = { params: Promise<{ id: string }> };

// GET single merchant sub-order (strict ownership check)
export async function GET(_: Request, { params }: RouteProps) {
  const merchant = await requireMerchant();
  if (isAuthError(merchant)) return merchant;
  if (!merchant.store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  const { id } = await params;

  const merchantOrder = await prisma.merchantOrder.findFirst({
    where: { id, storeId: merchant.store.id },
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          currency: true,
          status: true,
          shippingFullName: true,
          shippingPhone: true,
          shippingAddressLine1: true,
          shippingAddressLine2: true,
          shippingCity: true,
          shippingRegion: true,
          customerNotes: true,
          payments: {
            select: { status: true, verifiedAt: true, currency: true },
            where: { status: "SUCCESS" },
          },
        },
      },
      items: true,
    },
  });

  if (!merchantOrder) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json(merchantOrder);
}

// PATCH update own merchant sub-order fulfillment status
export async function PATCH(req: Request, { params }: RouteProps) {
  const merchant = await requireMerchant({ requireApproved: true });
  if (isAuthError(merchant)) return merchant;
  if (!merchant.store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const data = merchantOrderUpdateSchema.parse(body);

    const updated = await updateMerchantOrderStatus({
      merchantOrderId: id,
      actorId: merchant.user.id,
      actorRole: "MERCHANT",
      storeId: merchant.store.id,
      nextStatus: data.status,
      rejectionReason: data.rejectionReason,
      merchantNotes: data.merchantNotes,
      trackingNumber: data.trackingNumber,
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || "Invalid status update" },
        { status: 400 }
      );
    }
    if (err instanceof Error && err.message === "FORBIDDEN_OWNERSHIP") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (err instanceof Error && err.message === "Merchant order not found") {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order" },
      { status: 400 }
    );
  }
}
