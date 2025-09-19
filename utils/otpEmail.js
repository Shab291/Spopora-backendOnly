import nodemailer from "nodemailer";

// Create transporter (configure with your email service)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Send OTP email
const sendOTPEmail = async (email, otpCode) => {
  const mailOptions = {
    from: `"Spopora" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: "Password Reset OTP",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4F46E5;">Password Reset Request</h2>
        <p>You requested to reset your password. Use the OTP code below to proceed:</p>
        <div style="background-color: #f3f4f6; padding: 15px; text-align: center; margin: 20px 0;">
          <h1 style="margin: 0; color: #4F46E5; letter-spacing: 5px;">${otpCode}</h1>
        </div>
        <p>This OTP will expire in 10 minutes.</p>
        <p>If you didn't request this, please ignore this email.</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

// Send password reset success email
const sendPasswordResetSuccessEmail = async (email) => {
  const mailOptions = {
    from: `"Spopora" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: "Password Reset Successful",
    html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4F46E5;">Password Reset Successful</h2>
        <p>Your password has been successfully reset.</p>
        <p>If you did not perform this action, please contact support immediately.</p>
      </div>
        `,
  };
  await transporter.sendMail(mailOptions);
};

export { sendOTPEmail, sendPasswordResetSuccessEmail };
