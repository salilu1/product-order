import type { merchant_order_status, order_status, Prisma } from "@prisma/client";

/**
 * Allowed merchant fulfillment transitions.
 * Strict state machine prevents invalid jumps (e.g., DELIVERED -> PENDING).
 */
export const MERCHANT_ORDER_TRANSITIONS: Record<
  merchant_order_status,
  merchant_order_status[]
> = {
  PENDING: ["CONFIRMED", "PROCESSING", "CANCELLED", "REJECTED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "CANCELLED", "REJECTED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REJECTED: [],
};

export function canTransitionMerchantOrder(
  current: merchant_order_status,
  next: merchant_order_status
): boolean {
  if (current === next) return false;
  return MERCHANT_ORDER_TRANSITIONS[current]?.includes(next) ?? false;
}

/**
 * Derives the parent Order status from the statuses of all its MerchantOrder children.
 * Handles partial fulfillment, partial shipping, and partial rejection gracefully.
 */
export function deriveParentOrderStatus(
  childStatuses: merchant_order_status[],
  currentParentStatus: order_status
): order_status {
  if (childStatuses.length === 0) return currentParentStatus;

  const allTerminalNegative = childStatuses.every(
    (s) => s === "CANCELLED" || s === "REJECTED"
  );
  if (allTerminalNegative) {
    return "CANCELLED";
  }

  const active = childStatuses.filter(
    (s) => s !== "CANCELLED" && s !== "REJECTED"
  );

  const deliveredCount = active.filter((s) => s === "DELIVERED").length;
  const shippedOrDeliveredCount = active.filter(
    (s) => s === "SHIPPED" || s === "DELIVERED"
  ).length;
  const processingCount = active.filter((s) => s === "PROCESSING").length;
  const confirmedCount = active.filter((s) => s === "CONFIRMED").length;

  if (deliveredCount === active.length) return "DELIVERED";
  if (deliveredCount > 0) return "PARTIALLY_DELIVERED";
  if (shippedOrDeliveredCount === active.length) return "SHIPPED";
  if (shippedOrDeliveredCount > 0) return "PARTIALLY_SHIPPED";
  if (processingCount > 0) return "PROCESSING";
  if (confirmedCount > 0) return "CONFIRMED";
  return "PENDING";
}

export async function recalculateParentOrderStatus(
  tx: Prisma.TransactionClient,
  orderId: string
): Promise<order_status> {
  const parent = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      merchantOrders: { select: { status: true } },
    },
  });

  if (!parent) {
    throw new Error("Parent order not found");
  }

  // Do not overwrite FAILED or REFUNDED parent orders automatically
  if (parent.status === "FAILED" || parent.status === "REFUNDED") {
    return parent.status;
  }

  const nextStatus = deriveParentOrderStatus(
    parent.merchantOrders.map((mo) => mo.status),
    parent.status
  );

  if (nextStatus !== parent.status) {
    await tx.order.update({
      where: { id: orderId },
      data: { status: nextStatus },
    });
  }

  return nextStatus;
}
