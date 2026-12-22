import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(160),
  description: z.string().trim().min(5, "Description must be at least 5 characters").max(4000),
  sku: z.string().trim().max(80).optional(),
  price: z.coerce.number().positive("Price must be greater than zero").max(99999999),
  discountPrice: z.coerce.number().positive().max(99999999).nullable().optional(),
  stock: z.coerce.number().int("Stock must be an integer").nonnegative("Stock cannot be negative"),
  lowStockThreshold: z.coerce.number().int().nonnegative().default(5),
  categoryId: z.string().uuid("Invalid category ID"),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
}).refine(
  (data) =>
    data.discountPrice === null ||
    data.discountPrice === undefined ||
    data.discountPrice < data.price,
  {
    message: "Discount price must be lower than regular price",
    path: ["discountPrice"],
  }
);

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(5).max(4000).optional(),
  sku: z.string().trim().max(80).nullable().optional(),
  price: z.coerce.number().positive().max(99999999).optional(),
  discountPrice: z.coerce.number().positive().max(99999999).nullable().optional(),
  stock: z.coerce.number().int().nonnegative().optional(),
  lowStockThreshold: z.coerce.number().int().nonnegative().optional(),
  categoryId: z.string().uuid().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});

export const stockAdjustmentSchema = z.object({
  quantityChange: z.coerce.number().int().refine((v) => v !== 0, "Change cannot be zero"),
  type: z.enum(["RESTOCK", "ADJUSTMENT", "RETURN"]),
  reason: z.string().trim().min(2).max(300),
});
