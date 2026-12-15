import crypto from "crypto";

const SENTRY_DSN = process.env.SENTRY_DSN?.trim() || "";

const parseSentryDsn = (dsn) => {
  if (!dsn) return null;
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/\//g, "");
    const publicKey = u.username;
    if (!projectId || !publicKey) return null;
    return {
      endpoint: `${u.protocol}//${u.host}/api/${projectId}/envelope/`,
      dsn,
    };
  } catch {
    return null;
  }
};

const sentryConfig = parseSentryDsn(SENTRY_DSN);
export const isSentryConfigured = Boolean(sentryConfig);

/**
 * Captures unhandled server errors with structured logs and optional Sentry forwarding.
 */
export const captureException = (error, context = {}) => {
  const errObj = error instanceof Error ? error : new Error(String(error));
  const payload = {
    level: "error",
    timestamp: new Date().toISOString(),
    message: errObj.message,
    stack: process.env.NODE_ENV === "production" ? undefined : errObj.stack,
    ...context,
  };

  console.error("🚨 Server Error Captured:", JSON.stringify(payload));

  if (!sentryConfig) return;

  try {
    const eventId = crypto.randomBytes(16).toString("hex");
    const header = JSON.stringify({
      event_id: eventId,
      sent_at: new Date().toISOString(),
      dsn: sentryConfig.dsn,
    });
    const itemHeader = JSON.stringify({ type: "event" });
    const eventBody = JSON.stringify({
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "node",
      level: "error",
      environment: process.env.NODE_ENV || "development",
      message: { formatted: errObj.message },
      extra: { ...context, stack: errObj.stack },
    });

    fetch(sentryConfig.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope" },
      body: `${header}\n${itemHeader}\n${eventBody}`,
    }).catch(() => {});
  } catch {
    // Never let error reporting throw
  }
};

