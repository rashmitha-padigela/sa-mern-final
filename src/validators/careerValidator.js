import { z } from "zod";
import { emailSchema } from "./emailValidator.js";

export const careerSchema = z.object({
  firstName: z.string().trim().min(2, "First name must contain at least 2 characters.").max(80),

  lastName: z.string().trim().min(1, "Last name is required.").max(80),

  email: emailSchema,

  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, "Enter a valid phone number with country code."),

  experience: z.string().trim().min(1, "Please select your experience.").max(50),

  location: z.string().trim().min(2, "Please enter your location.").max(150),

  position: z.string().trim().min(2, "Please select a position.").max(150),

  coverLetter: z
    .string()
    .trim()
    .max(3000, "Cover letter cannot exceed 3000 characters.")
    .optional()
    .default(""),
});
