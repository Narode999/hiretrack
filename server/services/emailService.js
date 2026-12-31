
import nodemailer from "nodemailer";

const getTransporter = () => {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT);
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!host || !port || !user || !pass) {
    throw new Error("Email configuration is incomplete");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
};

export const verifyEmailConnection = async () => {
  try {
    const transporter = getTransporter();
    await transporter.verify();

    console.log("Email server connection successful");
    return true;
  } catch (error) {
    console.error("Email server connection failed:", error.message);
    return false;
  }
};

export const sendEmail = async ({ to, subject, html }) => {
  const transporter = getTransporter();

  return transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    html,
  });
};
