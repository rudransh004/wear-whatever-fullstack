"use server";
import nodemailer from 'nodemailer';
import { clientIp, takeRateLimit } from '../../lib/rate-limit';

const field = (formData: FormData, name: string, max: number) => {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

export async function sendContactEmail(formData: FormData) {
  // 1. Extract and validate data from the frontend form
  const name = field(formData, "name", 100);
  const email = field(formData, "email", 200);
  const subject = field(formData, "subject", 60) || "general";
  const orderId = field(formData, "orderId", 100);
  const message = field(formData, "message", 5000);

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
    return { success: false, error: "Please fill in your name, a valid email and a message." };
  }

  // Anti-spam: this is a public endpoint that sends email (process-local limit per IP)
  const limit = takeRateLimit(`contact:${await clientIp()}`, 5, 60 * 60 * 1000, 1);
  if (!limit.allowed) {
    return { success: false, error: "Too many messages sent. Please try again later." };
  }

  // 2. Configure the Mailtrap Transporter
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 2525,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    // 3. Dispatch the Email to the Sandbox
    await transporter.sendMail({
      from: `"WearWhatever System" <no-reply@wearwhatever.in>`, // The system sending it
      to: 'support.wearwhatever@gmail.com', // Your official support email
      replyTo: email, // If you hit reply, it goes to the customer
      subject: `[${subject.toUpperCase()}] New Inquiry from ${name.replace(/[\r\n]+/g, " ")}`,
      text: `
      WEAR WHATEVER - AUTOMATED CONTACT DISPATCH
      ------------------------------------------
      CUSTOMER NAME: ${name}
      CUSTOMER EMAIL: ${email}
      INQUIRY TYPE: ${subject}
      ORDER ID: ${orderId || 'NOT PROVIDED'}

      MESSAGE LOG:
      ${message}
      ------------------------------------------
      End of transmission.
      `
    });

    return { success: true };
  } catch (error) {
    console.error("Mailtrap Dispatch Failed:", error);
    return { success: false, error: "System failure. Could not transmit signal." };
  } finally {
    limit.release();
  }
}
