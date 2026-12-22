import { z } from "zod";

export const updateStoreSchema = z.object({
  name: z.string().trim().min(2, "Store name must be at least 2 characters").max(120).optional(),
  description: z.string().trim().max(1500).optional(),
  contactEmail: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  contactPhone: z.string().trim().min(9).max(20).optional().or(z.literal("")),
  address: z.string().trim().max(255).optional(),
  city: z.string().trim().max(80).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const reviewMerchantSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "SUSPENDED", "PENDING"]),
  rejectionReason: z.string().trim().max(500).optional(),
});

export const addressSchema = z.object({
  label: z.string().trim().max(50).optional(),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  phoneNumber: z.string().trim().min(9, "Phone number is required").max(20),
  addressLine1: z.string().trim().min(3, "Address line is required").max(255),
  addressLine2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(2, "City is required").max(80),
  region: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(80).default("Ethiopia"),
  isDefault: z.boolean().optional(),
});
