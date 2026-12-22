import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { APP_CURRENCY, generateTxRef, safeDecimal } from "@/lib/format";
import type { Prisma } from "@prisma/client";

const CHAPA_BASE_URL = "https://api.chapa.co/v1";
const CHAPA_TIMEOUT_MS = 15_000; // safe inside Vercel serverless limits

function getChapaSecretKey(): string {
  const key = process.env.CHAPA_SECRET_KEY;
  if (!key) {
    throw new Error("CHAPA_SECRET_KEY is not configured");
  }
  return key;
}

/**
 * Verifies Chapa webhook signature (HMAC-SHA256) using timing-safe comparison.
 */
export function verifyChapaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.CHAPA_WEBHOOK_SECRET;
  if (!secret) {
    // Reject unsigned webhooks in production when webhook secret isn't set
    if (process.env.NODE_ENV === "production") {
      console.error("CHAPA_WEBHOOK_SECRET is missing in production");
      return false;
    }
    return true;
  }
  if (!signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(signatureHeader, "hex")
    );
  } catch {
    return false;
  }
}

export async function initializeChapaPayment(params: {
  orderId: string;
  userId: string;
}) {
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      items: true,
      payments: { where: { status: "SUCCESS" } },
      user: {
        select: {
          email: true,
          firstName: true,
          lastName: true,
          phoneNumber: true,
        },
      },
    },
  });

  if (!order || order.userId !== params.userId) {
    throw new Error("Order not found");
  }

  if (order.payments.length > 0) {
    throw new Error("Order is already paid");
  }

  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    throw new Error(`Cannot pay for a ${order.status.toLowerCase()} order`);
  }

  // Re-compute authoritative total from order items
  const itemsTotal = order.items.reduce(
    (sum, item) => sum + safeDecimal(item.price) * item.quantity,
    0
  );
  const expectedTotal =
    safeDecimal(order.totalAmount) > 0 ? safeDecimal(order.totalAmount) : itemsTotal;

  if (expectedTotal <= 0) {
    throw new Error("Invalid order total");
  }

  // Ensure Chapa secret is configured BEFORE creating a PENDING payment record
  const secretKey = getChapaSecretKey();
  const txRef = generateTxRef(order.orderNumber || order.id);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      userId: params.userId,
      txRef,
      amount: expectedTotal.toFixed(2),
      currency: order.currency || APP_CURRENCY,
      status: "PENDING",
    },
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHAPA_TIMEOUT_MS);

  try {
    const chapaRes = await fetch(`${CHAPA_BASE_URL}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: expectedTotal.toFixed(2),
        currency: order.currency || APP_CURRENCY,
        email: order.user.email,
        first_name: order.user.firstName || "Customer",
        last_name: order.user.lastName || "User",
        phone_number: order.user.phoneNumber || undefined,
        tx_ref: txRef,
        callback_url: `${appUrl}/api/payments/chapa/webhook`,
        return_url: `${appUrl}/payment/chapa/return?tx_ref=${encodeURIComponent(txRef)}`,
      }),
      signal: controller.signal,
    });

    const text = await chapaRes.text();
    let chapaData: Record<string, unknown> = {};
    try {
      chapaData = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      chapaData = { raw: text };
    }

    const checkoutUrl = (chapaData?.data as { checkout_url?: string } | undefined)?.checkout_url;

    if (!chapaRes.ok || !checkoutUrl) {
      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: "FAILED",
            failureReason:
              typeof chapaData?.message === "string"
                ? chapaData.message
                : "Chapa initialization failed",
            chapaRaw: chapaData as Prisma.InputJsonValue,
          },
        }),
        prisma.paymentTransaction.create({
          data: {
            paymentId: payment.id,
            eventType: "INITIALIZE_FAILED",
            status: "FAILED",
            payload: chapaData as Prisma.InputJsonValue,
          },
        }),
      ]);

      throw new Error(
        typeof chapaData?.message === "string"
          ? chapaData.message
          : "Payment initialization failed"
      );
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          checkoutUrl,
          chapaRaw: chapaData as Prisma.InputJsonValue,
        },
      }),
      prisma.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          eventType: "INITIALIZED",
          status: "PENDING",
          payload: chapaData as Prisma.InputJsonValue,
        },
      }),
    ]);

    return { paymentId: payment.id, txRef, checkoutUrl };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Payment gateway timed out. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export type FinalizePaymentResult = {
  status: "SUCCESS" | "PENDING" | "FAILED" | "NOT_FOUND";
  orderId?: string;
  reason?: string;
};

/**
 * Shared, atomic, idempotent payment finalization service.
 * Safe under concurrent webhook + return-page verify calls.
 *
 * Guarantees:
 * - A successful payment is finalized ONCE (conditional `updateMany`).
 * - Inventory is decremented ONCE and never goes negative.
 * - Order amount AND currency are verified against Chapa's server response.
 * - Transient gateway failures leave payment PENDING instead of cancelling the order.
 */
export async function finalizeChapaPayment(
  txRef: string,
  source: "VERIFY" | "WEBHOOK" | "STATUS"
): Promise<FinalizePaymentResult> {
  const payment = await prisma.payment.findUnique({
    where: { txRef },
    include: {
      order: {
        include: {
          items: true,
          merchantOrders: true,
        },
      },
    },
  });

  if (!payment) {
    return { status: "NOT_FOUND", reason: "Payment not found" };
  }

  if (payment.status === "SUCCESS") {
    return { status: "SUCCESS", orderId: payment.orderId };
  }

  // Always verify directly with Chapa
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHAPA_TIMEOUT_MS);

  let chapaRes: Response;
  let chapaData: Record<string, unknown> = {};

  try {
    chapaRes = await fetch(
      `${CHAPA_BASE_URL}/transaction/verify/${encodeURIComponent(txRef)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${getChapaSecretKey()}`,
        },
        signal: controller.signal,
      }
    );
    const text = await chapaRes.text();
    chapaData = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch (err) {
    console.error("Chapa verify network error:", err);
    return {
      status: "PENDING",
      orderId: payment.orderId,
      reason: "Temporary verification error",
    };
  } finally {
    clearTimeout(timeout);
  }

  const dataNode = chapaData?.data as
    | {
        status?: string;
        amount?: string | number;
        currency?: string;
        id?: string | number;
        tx_ref?: string;
      }
    | undefined;

  const chapaStatus = dataNode?.status?.toLowerCase();
  const chapaAmount = safeDecimal(dataNode?.amount);
  const chapaCurrency = (dataNode?.currency || "").toUpperCase();
  const expectedAmount = safeDecimal(payment.amount);
  const expectedCurrency = (payment.currency || APP_CURRENCY).toUpperCase();

  // Still pending on Chapa side
  if (chapaRes.ok && chapaStatus === "pending") {
    return { status: "PENDING", orderId: payment.orderId };
  }

  // Failed verification (do NOT prematurely cancel the parent order — user may retry)
  if (!chapaRes.ok || chapaStatus !== "success") {
    const reason =
      typeof chapaData?.message === "string"
        ? chapaData.message
        : `Chapa status: ${chapaStatus || "unknown"}`;

    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: {
          status: "FAILED",
          failureReason: reason,
          chapaRaw: chapaData as Prisma.InputJsonValue,
        },
      }),
      prisma.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          eventType: `${source}_FAILED`,
          status: "FAILED",
          payload: chapaData as Prisma.InputJsonValue,
        },
      }),
    ]);

    return { status: "FAILED", orderId: payment.orderId, reason };
  }

  // Strict amount, currency, and tx_ref check
  const txRefMatches = !dataNode?.tx_ref || dataNode.tx_ref === txRef;
  const amountMatches = Math.abs(chapaAmount - expectedAmount) <= 0.01;
  const currencyMatches = !chapaCurrency || chapaCurrency === expectedCurrency;

  if (!txRefMatches || !amountMatches || !currencyMatches) {
    const reason = !txRefMatches
      ? "Transaction reference mismatch"
      : !amountMatches
        ? `Amount mismatch: expected ${expectedAmount}, got ${chapaAmount}`
        : `Currency mismatch: expected ${expectedCurrency}, got ${chapaCurrency}`;

    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { id: payment.id, status: { not: "SUCCESS" } },
        data: {
          status: "FAILED",
          failureReason: reason,
          chapaRaw: chapaData as Prisma.InputJsonValue,
        },
      }),
      prisma.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          eventType: `${source}_TAMPER_REJECTED`,
          status: "FAILED",
          payload: { reason, chapaData } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return { status: "FAILED", orderId: payment.orderId, reason };
  }

  // Atomic idempotent transition inside transaction
  const outcome = await prisma.$transaction(async (tx) => {
    const claim = await tx.payment.updateMany({
      where: {
        id: payment.id,
        status: { not: "SUCCESS" },
      },
      data: {
        status: "SUCCESS",
        verifiedAt: new Date(),
        chapaTxnId: dataNode?.id ? String(dataNode.id) : null,
        chapaRaw: chapaData as Prisma.InputJsonValue,
      },
    });

    // Already finalized by a concurrent webhook/verify call!
    if (claim.count === 0) {
      return { alreadyProcessed: true };
    }

    await tx.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        eventType: `${source}_SUCCESS`,
        status: "SUCCESS",
        payload: chapaData as Prisma.InputJsonValue,
      },
    });

    // Deduct stock atomically for every item (prevents negative stock on concurrency)
    for (const item of payment.order.items) {
      const currentProduct = await tx.product.findUnique({
        where: { id: item.productId },
        select: { stock: true, name: true },
      });

      const deducted = await tx.product.updateMany({
        where: {
          id: item.productId,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (deducted.count === 0) {
        // Flag anomaly in audit log without silently losing the payment record
        await tx.auditLog.create({
          data: {
            action: "PAYMENT_STOCK_SHORTFALL",
            entityType: "order",
            entityId: payment.orderId,
            metadata: {
              txRef,
              productId: item.productId,
              productName: currentProduct?.name ?? item.productName,
              requested: item.quantity,
              available: currentProduct?.stock ?? 0,
            },
          },
        });
        continue;
      }

      const prevStock = currentProduct?.stock ?? item.quantity;
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: "SALE",
          quantityChange: -item.quantity,
          previousStock: prevStock,
          newStock: prevStock - item.quantity,
          reason: `Order ${payment.order.orderNumber} paid (${txRef})`,
          referenceId: payment.orderId,
          performedById: payment.userId,
        },
      });
    }

    // Move parent order and pending merchant orders to CONFIRMED
    await tx.order.update({
      where: { id: payment.orderId },
      data: { status: "CONFIRMED" },
    });

    await tx.merchantOrder.updateMany({
      where: { orderId: payment.orderId, status: "PENDING" },
      data: { status: "CONFIRMED", confirmedAt: new Date() },
    });

    return { alreadyProcessed: false };
  });

  if (outcome.alreadyProcessed) {
    return { status: "SUCCESS", orderId: payment.orderId };
  }

  return { status: "SUCCESS", orderId: payment.orderId };
}
