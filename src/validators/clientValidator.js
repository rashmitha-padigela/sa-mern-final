import { z } from "zod";
import { emailSchema } from "./emailValidator.js";

export const clientSchema = z.object({
  fullName: z.string().trim().min(2, "Name must contain at least 2 characters.").max(120),

  email: emailSchema,

  phone: z
    .string()
    .trim()
    .regex(
      /^\+[1-9]\d{7,14}$/,
      "Enter a valid phone number with country code, e.g. +919876543210.",
    ),

  companyName: z.string().trim().min(2).max(160),

  designation: z.string().trim().max(100).optional().default(""),

  country: z.string().trim().min(2).max(100),

  industry: z.string().trim().min(2).max(100),

  serviceInterestedIn: z.string().trim().min(2).max(150),

  projectDescription: z.string().trim().min(20, "Please provide at least 20 characters.").max(5000),

  website: z
    .string()
    .trim()
    .max(300)
    .refine((value) => value === "" || /^https?:\/\/.+/i.test(value), "Enter a valid website URL.")
    .optional()
    .default(""),

  budget: z
    .enum([
      "",
      "Below 5 Lakhs",
      "5-15 Lakhs",
      "15-30 Lakhs",
      "30-50 Lakhs",
      "Above 50 Lakhs",
      "Not decided",
    ])
    .optional()
    .default(""),
});
