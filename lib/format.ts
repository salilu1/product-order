import crypto from "crypto";

export const APP_CURRENCY = "ETB";

export function formatCurrency(amount: number | string, currency = APP_CURRENCY): string {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function generateOrderNumber(prefix = "ORD"): string {
  const date = new Date();
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function generateTxRef(orderNumber: string): string {
  const cleanOrder = orderNumber.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `tx_${cleanOrder}_${Date.now().toString(36)}_${suffix}`.slice(0, 50);
}

export function safeDecimal(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function getEffectivePrice(price: number | string, discountPrice?: number | string | null): number {
  const base = safeDecimal(price);
  if (discountPrice === null || discountPrice === undefined) return base;
  const discount = safeDecimal(discountPrice);
  if (discount > 0 && discount < base) return discount;
  return base;
}
