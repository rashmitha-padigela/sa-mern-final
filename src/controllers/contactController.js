
import Contact from "../models/Contact.js";
import { createAndSendEmailOtp } from "../services/emailVerification.js";
import { sendPhoneOtp } from "../services/phoneOtpService.js";

export async function createContact(req, res, next) {
  try {
    const { firstName, email, phone, message } = req.validatedBody;

    // 1. Save the contact enquiry first.
    const contact = await Contact.create({
      firstName,
      email,
      phone,
      message,
      emailVerified: false,
      phoneVerified: false,
      status: "pending_verification",
    });

    // 2. Attempt both OTP deliveries independently.
    const [emailResult, phoneResult] = await Promise.allSettled([
      createAndSendEmailOtp({
        email,
        purpose: "contact",
        recordId: contact._id,
      }),
      sendPhoneOtp(phone),
    ]);

    // 3. Determine whether each delivery succeeded.
    const emailSent = emailResult.status === "fulfilled";
    const phoneSent = phoneResult.status === "fulfilled";

    // 4. Return the submission ID and delivery results.
    return res.status(201).json({
      success: true,
      message: "Contact enquiry received.",
      data: {
        recordId: contact._id,
        purpose: "contact",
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
    next(error);
  }
}

