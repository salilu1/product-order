import { z } from "zod";

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  phoneNumber: z
    .string()
    .trim()
    .min(9, "Phone number must be at least 9 characters")
    .max(20, "Phone number is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const merchantRegisterSchema = registerSchema.extend({
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  storeName: z.string().trim().min(2, "Store name is required").max(120),
  storeDescription: z.string().trim().max(1000).optional(),
  businessEmail: z.string().trim().toLowerCase().email("Invalid business email").optional().or(z.literal("")),
  businessPhone: z.string().trim().min(9).max(20).optional().or(z.literal("")),
  taxId: z.string().trim().max(60).optional(),
  city: z.string().trim().max(80).optional(),
  address: z.string().trim().max(255).optional(),
});

export const adminCreateUserSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  role: z.enum(["ADMIN", "MERCHANT", "CUSTOMER"]),
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phoneNumber: z.string().trim().min(9).max(20).optional(),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(["ADMIN", "MERCHANT", "CUSTOMER"]).optional(),
  isActive: z.boolean().optional(),
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phoneNumber: z.string().trim().min(9).max(20).optional(),
});

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  phoneNumber: z.string().trim().min(9).max(20).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(20, "Invalid or missing reset token"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
