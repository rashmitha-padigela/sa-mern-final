import Client from "../models/Client.js";
import { createAndSendEmailOtp } from "../services/emailVerification.js";
import { sendPhoneOtp } from "../services/phoneOtpService.js";

export async function createClient(req, res, next) {
  let client;

  try {
    const {
      fullName,
      email,
      phone,
      companyName,
      designation,
      country,
      industry,
      serviceInterestedIn,
      projectDescription,
      website,
      budget,
    } = req.validatedBody;

    // Save client enquiry
    client = await Client.create({
      fullName,
      email,
      phone,
      companyName,
      designation,
      country,
      industry,
      serviceInterestedIn,
      projectDescription,
      website,
      budget,
      status: "pending_verification",
    });

    // Send both verification codes
    const [emailResult, phoneResult] = await Promise.allSettled([
      createAndSendEmailOtp({
        email,
        purpose: "client",
        recordId: client._id,
      }),

      sendPhoneOtp(phone),
    ]);

    const emailSent = emailResult.status === "fulfilled";
    const phoneSent = phoneResult.status === "fulfilled";

    return res.status(201).json({
      success: true,
      message: "Client enquiry received.",
      data: {
  recordId: client._id,
  purpose: "client",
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
