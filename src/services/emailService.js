
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.example.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER || "placeholder-user",
    pass: process.env.SMTP_PASS || "placeholder-password",
  },
});

export async function sendEmailOtp(email, otp) {
  if (
    !process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASS ||
    !process.env.MAIL_FROM
  ) {
    throw new Error("Email SMTP configuration is not ready.");
  }

  return transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: "Your Spatial Alphabet verification code",
    text: `Your verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family:Arial,sans-serif;padding:24px">
        <h2>Spatial Alphabet</h2>
        <p>Use this verification code to verify your email address.</p>
        <h1 style="letter-spacing:8px">${otp}</h1>
        <p>This code expires in 5 minutes.</p>
        <p>Do not share this code with anyone.</p>
      </div>
    `,
  });
}
