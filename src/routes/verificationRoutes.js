
import { Router } from "express";

import {
  verifyEmailController,
  verifyPhoneController,
  resendEmailOtpController,
  resendPhoneOtpController,
} from "../controllers/verificationController.js";

import { validate } from "../middleware/validate.js";

import {
  verifyEmailSchema,
  verifyPhoneSchema,
  resendEmailSchema,
  resendPhoneSchema,
} from "../validators/verificationValidator.js";

const router = Router();

// Verify email OTP
router.post(
  "/email",
  validate(verifyEmailSchema),
  verifyEmailController
);

// Verify phone OTP
router.post(
  "/phone",
  validate(verifyPhoneSchema),
  verifyPhoneController
);

// Resend email OTP
router.post(
  "/email/resend",
  validate(resendEmailSchema),
  resendEmailOtpController
);

// Resend phone OTP
router.post(
  "/phone/resend",
  validate(resendPhoneSchema),
  resendPhoneOtpController
);

export default router;
