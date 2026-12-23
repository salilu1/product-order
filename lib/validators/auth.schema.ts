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

export const businessStoreSchema = z.object({
  businessName: z.string().trim().min(2, "Legal business name is required").max(120),
  storeName: z.string().trim().min(2, "Public store name is required").max(120),
  storeDescription: z
    .string()
    .trim()
    .min(10, "Store description must be at least 10 characters")
    .max(1500, "Store description is too long"),
  businessEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid store contact email"),
  businessPhone: z
    .string()
    .trim()
    .min(9, "Store phone number must be at least 9 characters")
    .max(20, "Store phone number is too long"),
  city: z.string().trim().min(2, "City is required").max(80),
  address: z
    .string()
    .trim()
    .min(3, "Street / area address is required")
    .max(255),
  taxId: z.string().trim().max(60).optional().or(z.literal("")),
});

export const merchantRegisterSchema = registerSchema.merge(businessStoreSchema);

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
