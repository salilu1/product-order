import { prisma } from "@/lib/prisma";
import { APP_CURRENCY, generateOrderNumber, getEffectivePrice, safeDecimal } from "@/lib/format";
import { canTransitionMerchantOrder, recalculateParentOrderStatus } from "@/lib/services/order-lifecycle";
import type { merchant_order_status, Prisma } from "@prisma/client";

export type CreateOrderInput = {
  userId: string;
  items: { productId: string; quantity: number }[];
  addressId?: string;
  shipping?: {
    fullName: string;
    phoneNumber: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    region?: string;
  };
  customerNotes?: string;
};

/**
 * Creates a multi-vendor parent `order`, groups items by `storeId`, creates a
 * separate `merchantOrder` per participating store, and stores immutable
 * purchase-time snapshots in `orderitem`.
 *
 * All prices, discounts, store ownership, and stock checks are computed on the server.
 */
export async function createMultiVendorOrder(input: CreateOrderInput) {
  if (!input.items || input.items.length === 0) {
    throw new Error("Order must contain at least one item");
  }

  // Deduplicate items by productId
  const qtyByProduct = new Map<string, number>();
  for (const item of input.items) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
  }
  const productIds = Array.from(qtyByProduct.keys());

  return prisma.$transaction(async (tx) => {
    // Resolve shipping snapshot from addressId (ownership-verified) or inline shipping
    let shippingSnapshot = input.shipping ?? null;
    if (input.addressId) {
      const address = await tx.address.findFirst({
        where: { id: input.addressId, userId: input.userId },
      });
      if (!address) {
        throw new Error("Selected delivery address not found");
      }
      shippingSnapshot = {
        fullName: address.fullName,
        phoneNumber: address.phoneNumber,
        addressLine1: address.addressLine1,
        addressLine2: address.addressLine2 ?? undefined,
        city: address.city,
        region: address.region ?? undefined,
      };
    }

    const products = await tx.product.findMany({
      where: {
        id: { in: productIds },
        status: "ACTIVE",
        store: {
          status: "ACTIVE",
          merchantProfile: {
            status: "APPROVED",
          },
        },
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            commissionRate: true,
          },
        },
      },
    });

    if (products.length !== productIds.length) {
      throw new Error(
        "One or more products are unavailable, inactive, or belong to a suspended store"
      );
    }

    // Group products by storeId
    type GroupedItem = {
      product: (typeof products)[number];
      quantity: number;
      unitPrice: number;
      discountApplied: number;
      lineSubtotal: number;
    };

    const byStore = new Map<string, { store: NonNullable<(typeof products)[number]["store"]>; items: GroupedItem[] }>();
    let orderSubtotal = 0;
    let orderDiscountTotal = 0;

    for (const product of products) {
      const quantity = qtyByProduct.get(product.id)!;

      if (quantity > product.stock) {
        throw new Error(`Insufficient stock for "${product.name}" (available: ${product.stock})`);
      }

      if (!product.store) {
        throw new Error(`Product "${product.name}" is not assigned to an active store`);
      }

      const regularPrice = safeDecimal(product.price);
      const effectivePrice = getEffectivePrice(
        product.price.toString(),
        product.discountPrice?.toString() ?? null
      );
      const lineDiscount = (regularPrice - effectivePrice) * quantity;
      const lineSubtotal = effectivePrice * quantity;

      orderSubtotal += regularPrice * quantity;
      orderDiscountTotal += lineDiscount;

      const group = byStore.get(product.store.id) ?? {
        store: product.store,
        items: [],
      };
      group.items.push({
        product,
        quantity,
        unitPrice: effectivePrice,
        discountApplied: lineDiscount,
        lineSubtotal,
      });
      byStore.set(product.store.id, group);
    }

    const shippingFee = 0; // Configurable later
    const totalAmount = orderSubtotal - orderDiscountTotal + shippingFee;
    const parentOrderNumber = generateOrderNumber("ORD");

    // 1. Create parent order
    const parentOrder = await tx.order.create({
      data: {
        orderNumber: parentOrderNumber,
        userId: input.userId,
        status: "PENDING",
        currency: APP_CURRENCY,
        subtotal: orderSubtotal.toFixed(2),
        discountTotal: orderDiscountTotal.toFixed(2),
        shippingFee: shippingFee.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        shippingFullName: shippingSnapshot?.fullName ?? null,
        shippingPhone: shippingSnapshot?.phoneNumber ?? null,
        shippingAddressLine1: shippingSnapshot?.addressLine1 ?? null,
        shippingAddressLine2: shippingSnapshot?.addressLine2 ?? null,
        shippingCity: shippingSnapshot?.city ?? null,
        shippingRegion: shippingSnapshot?.region ?? null,
        customerNotes: input.customerNotes ?? null,
      },
    });

    // 2. Create one merchantOrder per store + snapshotted orderItems
    let storeIndex = 1;
    for (const [, group] of byStore) {
      const storeSubtotal = group.items.reduce((sum, i) => sum + i.lineSubtotal, 0);
      const storeCommissionRate = safeDecimal(group.store.commissionRate);
      const commissionAmount = Number(((storeSubtotal * storeCommissionRate) / 100).toFixed(2));
      const merchantOrderNumber = `${parentOrderNumber}-M${storeIndex++}`;

      const merchantOrder = await tx.merchantOrder.create({
        data: {
          orderNumber: merchantOrderNumber,
          orderId: parentOrder.id,
          storeId: group.store.id,
          status: "PENDING",
          subtotal: storeSubtotal.toFixed(2),
          shippingFee: "0.00",
          commissionAmount: commissionAmount.toFixed(2),
          totalAmount: storeSubtotal.toFixed(2),
        },
      });

      await tx.orderitem.createMany({
        data: group.items.map((item) => ({
          orderId: parentOrder.id,
          merchantOrderId: merchantOrder.id,
          productId: item.product.id,
          storeId: group.store.id,
          productName: item.product.name,
          productSku: item.product.sku,
          productImageUrl: item.product.imageUrl,
          storeName: group.store.name,
          quantity: item.quantity,
          price: item.unitPrice.toFixed(2),
          subtotal: item.lineSubtotal.toFixed(2),
        })),
      });
    }

    // 3. Return full order graph (with safe user fields excluded)
    return tx.order.findUniqueOrThrow({
      where: { id: parentOrder.id },
      include: {
        merchantOrders: {
          include: {
            store: { select: { id: true, name: true, slug: true, logoUrl: true } },
            items: true,
          },
        },
        items: true,
        payments: true,
      },
    });
  });
}

/**
 * Updates a single merchant's sub-order status with strict state-machine validation,
 * merchant-only role enforcement, store ownership check, and parent order status sync.
 */
export async function updateMerchantOrderStatus(params: {
  merchantOrderId: string;
  actorId: string;
  actorRole: "MERCHANT";
  storeId: string;
  nextStatus: merchant_order_status;
  rejectionReason?: string;
  merchantNotes?: string;
  trackingNumber?: string;
}) {
  if (params.actorRole !== "MERCHANT" || !params.storeId) {
    throw new Error("FORBIDDEN_ADMIN_READONLY");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.merchantOrder.findUnique({
      where: { id: params.merchantOrderId },
      include: {
        order: {
          include: {
            payments: { where: { status: "SUCCESS" } },
          },
        },
        items: true,
      },
    });

    if (!existing) {
      throw new Error("Merchant order not found");
    }

    if (existing.storeId !== params.storeId) {
      throw new Error("FORBIDDEN_OWNERSHIP");
    }

    // Only allow fulfillment progression (CONFIRMED/PROCESSING/SHIPPED/DELIVERED) if paid
    const isPaid = existing.order.payments.length > 0;
    const fulfillmentStatuses: merchant_order_status[] = [
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
    ];
    if (fulfillmentStatuses.includes(params.nextStatus) && !isPaid) {
      throw new Error("Cannot fulfill an unpaid order");
    }

    if (!canTransitionMerchantOrder(existing.status, params.nextStatus)) {
      throw new Error(
        `Invalid status transition from ${existing.status} to ${params.nextStatus}`
      );
    }

    const now = new Date();
    const data: Prisma.merchantOrderUpdateInput = {
      status: params.nextStatus,
      ...(params.merchantNotes !== undefined && { merchantNotes: params.merchantNotes }),
      ...(params.rejectionReason !== undefined && { rejectionReason: params.rejectionReason }),
      ...(params.trackingNumber !== undefined && { trackingNumber: params.trackingNumber }),
      ...(params.nextStatus === "CONFIRMED" && !existing.confirmedAt && { confirmedAt: now }),
      ...(params.nextStatus === "SHIPPED" && !existing.shippedAt && { shippedAt: now }),
      ...(params.nextStatus === "DELIVERED" && !existing.deliveredAt && { deliveredAt: now }),
      ...((params.nextStatus === "CANCELLED" || params.nextStatus === "REJECTED") && {
        cancelledAt: now,
      }),
    };

    const updated = await tx.merchantOrder.update({
      where: { id: existing.id },
      data,
    });

    // Restore stock if a paid sub-order is cancelled or rejected
    if (
      isPaid &&
      (params.nextStatus === "CANCELLED" || params.nextStatus === "REJECTED")
    ) {
      for (const item of existing.items) {
        const prod = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stock: true },
        });
        if (!prod) continue;
        const nextStock = prod.stock + item.quantity;
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: nextStock },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: "CANCELLATION",
            quantityChange: item.quantity,
            previousStock: prod.stock,
            newStock: nextStock,
            reason: `Merchant order ${existing.orderNumber} ${params.nextStatus.toLowerCase()}`,
            referenceId: existing.id,
            performedById: params.actorId,
          },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        action: `MERCHANT_ORDER_${params.nextStatus}`,
        entityType: "merchantOrder",
        entityId: existing.id,
        metadata: {
          previousStatus: existing.status,
          nextStatus: params.nextStatus,
          orderId: existing.orderId,
          rejectionReason: params.rejectionReason ?? null,
        },
      },
    });

    await recalculateParentOrderStatus(tx, existing.orderId);

    return updated;
  });
}
