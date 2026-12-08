

import mongoose from "mongoose";

import Contact from "../models/Contact.js";
import Career from "../models/Career.js";
import Client from "../models/Client.js";

import {
  verifyEmailOtp,
  createAndSendEmailOtp,
} from "../services/emailVerification.js";

import {
  sendPhoneOtp,
  verifyPhoneOtp,
  resendPhoneOtp,
} from "../services/phoneOtpService.js";


// --------------------------------------------------
// 1. Map each submission purpose to its MongoDB model
// --------------------------------------------------

const submissionModels = {
  contact: Contact,
  careers: Career,
  client: Client,
};

function getSubmissionModel(purpose) {
  const Model = submissionModels[purpose];

  if (!Model) {
    throw Object.assign(
      new Error("Invalid submission type."),
      { statusCode: 400 }
    );
  }

  return Model;
}


// --------------------------------------------------
// 2. Common error response helper
// --------------------------------------------------

function handleVerificationError(res, error, operation) {
  console.error(`${operation} error:`, error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "An unexpected error occurred. Please try again.",
  });
}


// --------------------------------------------------
// 3. Verify email OTP
// --------------------------------------------------

export async function verifyEmailController(req, res) {
  let session;

  try {
    const { purpose, recordId, email, otp } = req.validatedBody;

    const SubmissionModel = getSubmissionModel(purpose);

    session = await mongoose.startSession();

    let verificationResult;

    await session.withTransaction(async () => {

      // Find the submission inside the transaction.
      const submission = await SubmissionModel
        .findById(recordId)
        .session(session);

      if (!submission) {
        throw Object.assign(
          new Error("Submission not found."),
          { statusCode: 404 }
        );
      }

      // Ensure the submitted email belongs to this record.
      if (submission.email !== email) {
        throw Object.assign(
          new Error("Email does not match this submission."),
          { statusCode: 403 }
        );
      }

      // Prevent verifying an already-verified email.
      if (submission.emailVerified) {
        throw Object.assign(
          new Error("This email has already been verified."),
          { statusCode: 409 }
        );
      }

      // Verify and consume the OTP using the same transaction.
      verificationResult = await verifyEmailOtp({
        email,
        purpose,
        recordId,
        otp,
        session,
      });

      // Incorrect OTP: preserve the failed-attempt update,
      // but do not mark the submission as verified.
      if (!verificationResult.verified) {
        return;
      }

      submission.emailVerified = true;
      submission.emailVerifiedAt = new Date();

      // Overall verification requires both email and phone.
      if (submission.emailVerified && submission.phoneVerified) {
        submission.status = "verified";
      }

      await submission.save({ session });
    });

    if (!verificationResult.verified) {
      return res.status(400).json({
        success: false,
        message: verificationResult.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Email successfully verified.",
      emailVerified: true,
    });

  } catch (error) {
    return handleVerificationError(
      res,
      error,
      "Email verification"
    );

  } finally {
    if (session) {
      await session.endSession();
    }
  }
}


// --------------------------------------------------
// 4. Verify phone OTP through MSG91
// --------------------------------------------------

export async function verifyPhoneController(req, res) {
  let session;

  try {
    const { purpose, recordId, phone, otp } = req.validatedBody;

    const SubmissionModel = getSubmissionModel(purpose);

    // First, confirm that the submission exists and owns this phone.
    const submission = await SubmissionModel.findById(recordId);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    if (submission.phone !== phone) {
      return res.status(403).json({
        success: false,
        message: "Phone number does not match this submission.",
      });
    }

    if (submission.phoneVerified) {
      return res.status(409).json({
        success: false,
        message: "This phone number has already been verified.",
      });
    }

    // MSG91 verifies the OTP externally.
    // This operation cannot participate in a MongoDB transaction.
    await verifyPhoneOtp(phone, otp);

    // Only after MSG91 confirms success do we update MongoDB.
    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      // Re-read the submission inside the transaction.
      const currentSubmission = await SubmissionModel
        .findById(recordId)
        .session(session);

      if (!currentSubmission) {
        throw Object.assign(
          new Error("Submission not found."),
          { statusCode: 404 }
        );
      }

      if (currentSubmission.phone !== phone) {
        throw Object.assign(
          new Error("Phone number does not match this submission."),
          { statusCode: 403 }
        );
      }

      if (currentSubmission.phoneVerified) {
        return;
      }

      currentSubmission.phoneVerified = true;
      currentSubmission.phoneVerifiedAt = new Date();

      // Overall verification requires both email and phone.
      if (currentSubmission.emailVerified && currentSubmission.phoneVerified) {
        currentSubmission.status = "verified";
      }

      await currentSubmission.save({ session });
    });

    return res.status(200).json({
      success: true,
      message: "Phone successfully verified.",
      phoneVerified: true,
    });

  } catch (error) {
    return handleVerificationError(
      res,
      error,
      "Phone verification"
    );

  } finally {
    if (session) {
      await session.endSession();
    }
  }
}


// --------------------------------------------------
// 5. Resend email OTP
// --------------------------------------------------

export async function resendEmailOtpController(req, res) {
  try {
    const { purpose, recordId, email } = req.validatedBody;

    const SubmissionModel = getSubmissionModel(purpose);

    const submission = await SubmissionModel.findById(recordId);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    if (submission.email !== email) {
      return res.status(403).json({
        success: false,
        message: "Email does not match this submission.",
      });
    }

    if (submission.emailVerified) {
      return res.status(409).json({
        success: false,
        message: "This email has already been verified.",
      });
    }

    const result = await createAndSendEmailOtp({
      email,
      purpose,
      recordId,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });

  } catch (error) {
    return handleVerificationError(
      res,
      error,
      "Email OTP resend"
    );
  }
}


// --------------------------------------------------
// 6. Resend phone OTP through MSG91
// --------------------------------------------------

export async function resendPhoneOtpController(req, res) {
  try {
    const { purpose, recordId, phone } = req.validatedBody;

    const SubmissionModel = getSubmissionModel(purpose);

    const submission = await SubmissionModel.findById(recordId);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    if (submission.phone !== phone) {
      return res.status(403).json({
        success: false,
        message: "Phone number does not match this submission.",
      });
    }

    if (submission.phoneVerified) {
      return res.status(409).json({
        success: false,
        message: "This phone number has already been verified.",
      });
    }

    await resendPhoneOtp(phone);

    return res.status(200).json({
      success: true,
      message: "Phone verification code resent.",
    });

  } catch (error) {
    return handleVerificationError(
      res,
      error,
      "Phone OTP resend"
    );
  }
}
