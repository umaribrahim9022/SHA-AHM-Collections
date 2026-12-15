import { configDotenv } from "dotenv";
configDotenv();
import nodemailer from "nodemailer";


export const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || "shaahm.pk@gmail.com",
    pass: (process.env.EMAIL_PASS || "").replace(/\s+/g, "")
  }
});