import { z } from "zod";

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid("Invalid product ID"),
        quantity: z.number().int().positive("Quantity must be at least 1").max(999),
      })
    )
    .min(1, "Order must contain at least one item"),
  addressId: z.string().uuid().optional(),
  shipping: z
    .object({
      fullName: z.string().trim().min(2).max(120),
      phoneNumber: z.string().trim().min(9).max(20),
      addressLine1: z.string().trim().min(3).max(255),
      addressLine2: z.string().trim().max(255).optional(),
      city: z.string().trim().min(2).max(80),
      region: z.string().trim().max(80).optional(),
    })
    .optional(),
  customerNotes: z.string().trim().max(500).optional(),
});

export const parentOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "PARTIALLY_SHIPPED",
    "SHIPPED",
    "PARTIALLY_DELIVERED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
    "FAILED",
    "REFUNDED",
  ]),
  cancellationReason: z.string().trim().max(500).optional(),
});

export const merchantOrderUpdateSchema = z.object({
  status: z.enum([
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "REJECTED",
  ]),
  rejectionReason: z.string().trim().max(500).optional(),
  merchantNotes: z.string().trim().max(500).optional(),
  trackingNumber: z.string().trim().max(120).optional(),
});

export const cartAddSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z.coerce.number().int().positive().max(999).default(1),
});

export const cartUpdateSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z.coerce.number().int().positive().max(999),
});

export const cartDeleteSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
});
