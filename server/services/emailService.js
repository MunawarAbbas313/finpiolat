const nodemailer = require("nodemailer");

const EMAIL_HOST = process.env.EMAIL_HOST;
const EMAIL_PORT = process.env.EMAIL_PORT;
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5175";
const transporter = nodemailer.createTransport({
  service: "gmail",   // ← replaces host/port entirely
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

async function sendResetEmail(to, token) {
  const resetUrl = `${CLIENT_URL}/reset-password/${token}`;
  const mailOptions = {
    from: `FinPilot AI <${EMAIL_USER}>`,
    to,
    subject: "Reset your FinPilot password",
    html: `
      <h2>Reset your password</h2>
      <p>Click the link below to reset your password. This link is valid for 10 minutes.</p>
      <a href="${resetUrl}" style="color:#10b981;font-weight:bold;">Reset Password</a>
      <p>If you did not request this, you can ignore this email.</p>
    `,
  };
  await transporter.sendMail(mailOptions);
}

module.exports = { sendResetEmail };
