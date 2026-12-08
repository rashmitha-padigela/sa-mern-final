
import fs from "fs/promises";
import path from "path";

import Career from "../models/Career.js";
import { createAndSendEmailOtp } from "../services/emailVerification.js";
import { sendPhoneOtp } from "../services/phoneOtpService.js";

export async function createCareer(req, res, next) {
  let application;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload your PDF resume.",
      });
    }

    const {
      firstName,
      lastName,
      email,
      phone,
      experience,
      location,
      position,
      coverLetter,
    } = req.validatedBody;

    // Save applicant details and resume reference
    application = await Career.create({
      firstName,
      lastName,
      email,
      phone,
      experience,
      location,
      position,
      coverLetter,

      resume: {
        originalName: path.basename(req.file.originalname),

        // Multer diskStorage generates the filename
        storageKey: req.file.filename,

        mimeType: req.file.mimetype,
        size: req.file.size,
      },

      emailVerified: false,
      phoneVerified: false,
      status: "pending_verification",
    });

    // Attempt both OTP deliveries independently
    const [emailResult, phoneResult] = await Promise.allSettled([
      createAndSendEmailOtp({
        email,
        purpose: "careers",
        recordId: application._id,
      }),

      sendPhoneOtp(phone),
    ]);

    const emailSent = emailResult.status === "fulfilled";
    const phoneSent = phoneResult.status === "fulfilled";

    return res.status(201).json({
      success: true,
      message: "Career application received.",
      data: {
        recordId: application._id,
        purpose: "careers",
        verificationRequired: {
          email: true,
          phone: true,
        },
        otpDelivery: {
          email: emailSent,
          phone: phoneSent,
        },
      },
    });
  } catch (error) {
    // If database creation failed, remove the uploaded file
    if (!application && req.file?.path) {
      await fs.unlink(req.file.path).catch(() => {});
    }

    next(error);
  }
}
