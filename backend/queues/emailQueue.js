// queues/emailQueue.js

import { Queue } from "bullmq";
import redis from "../config/redisClients.js";

let emailQueue = null;

try {
  emailQueue = new Queue("product-email-queue", {
    connection: redis,
  });
  emailQueue.on("error", (err) => {
    // Avoid unhandled rejection on queue
  });
  console.log("✅ Email queue initialized");
} catch (err) {
  console.warn("⚠️  Email queue disabled:", err.message);
}

export { emailQueue };