// workers/emailWorker.js

import { Worker } from "bullmq";
import { createBullConnectionOptions } from "../config/redisClients.js";
import prisma from "../config/db.js";
import { transporter } from "../config/email.js";

let emailWorker = null;
const connection = createBullConnectionOptions();

if (connection) {
  try {
    emailWorker = new Worker(
      "product-email-queue",
      async (job) => {
        console.log(`📧 Processing email job ${job.id}`);
        const { productId } = job.data;
        const product = await prisma.products.findUnique({
          where: { id: productId },
        });
        if (!product) throw new Error(`Product ${productId} not found`);

        const customers = await prisma.customer.findMany({
          where: { role: "Customer" },
          select: { id: true, email: true },
        });

        console.log(`📨 Sending product email to ${customers.length} customers`);
        for (const customer of customers) {
          await transporter.sendMail({
            from: `"Sha Ahm Collections" <${process.env.EMAIL_USER || "shaahm.pk@gmail.com"}>`,
            to: customer.email,
            subject: `🛍️ New Product: ${product.title}`,
            html: `<div style="font-family: Arial, sans-serif;">
            <h1 style="color:#b8893a;">Sha Ahm Collections</h1>
            <h3>New Arrival!</h3>
            <h2>${product.title}</h2>
            <img src="${product.productImg}" alt="${product.title}" width="300"/>
            <p>${product.description}</p>
            <p><strong>Price:</strong> Rs. ${product.price}</p>
            <p><strong>Discount:</strong> ${product.Discount || 0}%</p>
            <a href="${process.env.FRONTEND_URL || "http://localhost:5173"}/product/${product.id}">View Product</a>
          </div>`,
          });
        }
      },
      {
        connection,
        concurrency: 5,
      }
    );

    emailWorker.on("error", () => {
      // Avoid unhandled rejection on worker
    });

    emailWorker.on("completed", (job) => {
      console.log(`✅ Email job ${job.id} completed`);
    });

    emailWorker.on("failed", (job, error) => {
      console.error(`❌ Email job ${job?.id} failed:`, error.message);
    });
  } catch (err) {
    console.warn("⚠️  Email worker disabled:", err.message);
  }
}

export default emailWorker;