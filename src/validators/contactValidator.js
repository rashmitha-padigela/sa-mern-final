import { z } from "zod";
import { emailSchema } from "./emailValidator.js";

export const contactSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name must contain at least 2 characters.")
    .max(80, "First name cannot exceed 80 characters."),

  email: emailSchema,
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, "Enter a valid phone number with country code."),

  message: z
    .string()
    .trim()
    .min(10, "Message must contain at least 10 characters.")
    .max(5000, "Message cannot exceed 5000 characters."),
});
