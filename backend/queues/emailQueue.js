// queues/emailQueue.js

import { Queue } from "bullmq";
import { createBullConnectionOptions } from "../config/redisClients.js";

let emailQueue = null;
const connection = createBullConnectionOptions();

if (connection) {
  try {
    emailQueue = new Queue("product-email-queue", { connection });
    emailQueue.on("error", () => {
      // Avoid unhandled rejection on queue
    });
    console.log("✅ Email queue initialized");
  } catch (err) {
    console.warn("⚠️  Email queue disabled:", err.message);
  }
} else {
  console.log("ℹ️  Email queue disabled (no REDIS_URL / REDIS_HOST configured)");
}

export { emailQueue };