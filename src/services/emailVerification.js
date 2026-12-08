import crypto from "crypto";
import EmailVerification from "../models/EmailVerification.js";
import { sendEmailOtp } from "./emailService.js";

const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

// Hash the OTP before storing it in MongoDB.
function hashOtp(otp) {
  const secret = process.env.OTP_SECRET;

  if (!secret) {
    throw new Error("OTP_SECRET is missing from environment configuration.");
  }

  return crypto.createHmac("sha256", secret).update(otp).digest("hex");
}

// Generate and send a new email OTP.
export async function createAndSendEmailOtp({ email, purpose, recordId }) {
  const normalizedEmail = email.toLowerCase().trim();

  // Find the most recent OTP request, regardless of its status.
  const latestRequest = await EmailVerification.findOne({
    email: normalizedEmail,
    purpose,
    recordId,
  }).sort({ createdAt: -1 });

  // Enforce resend cooldown.
  if (latestRequest) {
    const elapsed = (Date.now() - latestRequest.createdAt.getTime()) / 1000;

    if (elapsed < RESEND_COOLDOWN_SECONDS) {
      throw new Error("Please wait before requesting another OTP.");
    }
  }

  // Invalidate previous active OTPs instead of deleting them.
  await EmailVerification.updateMany(
    {
      email: normalizedEmail,
      purpose,
      recordId,
      consumedAt: null,
      invalidatedAt: null,
    },
    {
      $set: { invalidatedAt: new Date() },
    },
  );

  // Generate a six-digit OTP.
  const otp = crypto.randomInt(100000, 1000000).toString();

  const verification = await EmailVerification.create({
    email: normalizedEmail,
    purpose,
    recordId,
    otpHash: hashOtp(otp),
    expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
    attempts: 0,
  });

  try {
    await sendEmailOtp(normalizedEmail, otp);
  } catch (error) {
    // Preserve the record, but make this OTP unusable.
    await EmailVerification.updateOne(
      { _id: verification._id },
      { $set: { invalidatedAt: new Date() } },
    );

    throw new Error("Unable to send verification email. Please try again.");
  }

  return {
    message: "Email verification code sent.",
    expiresIn: OTP_EXPIRY_MINUTES * 60,
  };
}


// Verify the submitted email OTP.
export async function verifyEmailOtp({
  email,
  purpose,
  recordId,
  otp,
  session,
}) {
  const normalizedEmail = email.toLowerCase().trim();

  // Find the active OTP within the current transaction.
  const verification = await EmailVerification.findOne({
    email: normalizedEmail,
    purpose,
    recordId,
    consumedAt: null,
    invalidatedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .session(session);

  if (!verification) {
    throw new Error("OTP expired or not found. Request a new code.");
  }

  if (verification.attempts >= MAX_ATTEMPTS) {
    throw new Error("Maximum verification attempts reached.");
  }

  // Increment the attempt counter.
  verification.attempts += 1;

  const submittedOtp = String(otp);
  const validFormat = /^[0-9]{6}$/.test(submittedOtp);

  const valid =
    validFormat &&
    crypto.timingSafeEqual(
      Buffer.from(verification.otpHash, "hex"),
      Buffer.from(hashOtp(submittedOtp), "hex"),
    );

  // Save incorrect attempts instead of throwing inside the transaction.
  if (!valid) {
    await verification.save({ session });

    return {
      verified: false,
      message: "Incorrect verification code.",
    };
  }

  // Consume the OTP after successful verification.
  verification.consumedAt = new Date();

  await verification.save({ session });

  return {
    verified: true,
    message: "Email successfully verified.",
  };
}



