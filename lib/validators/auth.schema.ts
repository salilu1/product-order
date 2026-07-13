import { z } from "zod";

export const registerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email"),
  phoneNumber: z.string().min(9, "Phone number must be at least 9 characters").max(15, "Phone number is too long"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
