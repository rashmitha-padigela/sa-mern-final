
import { z } from "zod";
import { emailSchema } from "./emailValidator.js";

// Only these three submission types can request verification.
const purposeSchema = z.enum(["contact", "careers", "client"]);

// MongoDB document IDs must contain exactly 24 hexadecimal characters.
const recordIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid submission ID.");

// Phone numbers must use international E.164 format.
const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^\+[1-9]\d{7,14}$/,
    "Enter a valid phone number with country code."
  );

// Every verification request needs these two fields.
const baseVerificationSchema = {
  purpose: purposeSchema,
  recordId: recordIdSchema,
};

// Verify email OTP.
export const verifyEmailSchema = z.object({
  ...baseVerificationSchema,
  email: emailSchema,
  otp: z.string().regex(/^[0-9]{6}$/, "OTP must contain exactly 6 digits."),
}).strict();

// Verify phone OTP.
export const verifyPhoneSchema = z.object({
  ...baseVerificationSchema,
  phone: phoneSchema,
  otp: z.string().regex(/^[0-9]{6}$/, "OTP must contain exactly 6 digits."),
}).strict();

// Request another email OTP.
export const resendEmailSchema = z.object({
  ...baseVerificationSchema,
  email: emailSchema,
}).strict();

// Request another phone OTP.
export const resendPhoneSchema = z.object({
  ...baseVerificationSchema,
  phone: phoneSchema,
}).strict();
