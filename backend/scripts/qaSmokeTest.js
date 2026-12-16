import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const BASE_URL = (process.env.QA_BASE_URL || "http://localhost:8001").replace(/\/+$/, "");

const results = [];

async function runCheck(name, fn) {
  const start = Date.now();
  try {
    const detail = await fn();
    results.push({ name, status: "PASS", ms: Date.now() - start, detail: detail || "" });
    console.log(`PASS  ${name}${detail ? ` (${detail})` : ""} [${Date.now() - start}ms]`);
  } catch (err) {
    results.push({ name, status: "FAIL", ms: Date.now() - start, detail: err.message });
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}

async function fetchJson(route, options = {}) {
  const res = await fetch(`${BASE_URL}${route}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // keep null
  }
  return { status: res.status, json, text };
}

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

console.log(`\nRunning Sha Ahm Collections QA Smoke Tests against ${BASE_URL}\n`);

// 1. Static asset & frontend code hygiene checks
await runCheck("Frontend public assets exist", async () => {
  const requiredAssets = [
    "frontend/public/logo.webp",
    "frontend/public/hero/dress-1.webp",
    "frontend/public/hero/dress-2.webp",
    "frontend/public/hero/dress-3.webp",
    "frontend/public/hero/dress-4.webp",
    "frontend/public/hero/dress-5.webp",
  ];
  for (const rel of requiredAssets) {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, rel)), `Missing asset: ${rel}`);
  }
  return `${requiredAssets.length} assets verified`;
});

await runCheck("No stale localhost:8000 or missing placeholder-product.png in frontend/src", async () => {
  const files = walkFiles(path.join(REPO_ROOT, "frontend", "src"), [".js", ".jsx", ".ts", ".tsx"]);
  const badHits = [];
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    if (content.includes("localhost:8000")) badHits.push(`${path.basename(file)} (localhost:8000)`);
    if (content.includes("placeholder-product.png")) badHits.push(`${path.basename(file)} (placeholder-product.png)`);
  }
  assert.equal(badHits.length, 0, `Found stale references: ${badHits.join(", ")}`);
  return `${files.length} files scanned`;
});

// 2. Public Catalog API Checks
let firstCategoryId = null;

await runCheck("GET /categories returns active categories", async () => {
  const { status, json } = await fetchJson("/categories");
  assert.equal(status, 200, `Expected 200, got ${status}`);
  assert.equal(json?.success, true, "Expected success: true");
  assert.ok(Array.isArray(json?.data) && json.data.length >= 4, "Expected at least 4 categories");
  firstCategoryId = json.data[0].id || json.data[0]._id;
  return `${json.data.length} categories`;
});

await runCheck("GET /guest/products returns product listings", async () => {
  const { status, json } = await fetchJson("/guest/products");
  assert.equal(status, 200, `Expected 200, got ${status}`);
  assert.equal(json?.success, true, "Expected success: true");
  assert.ok(Array.isArray(json?.data) && json.data.length > 0, "Expected non-empty product list");
  return `${json.data.length} products`;
});

await runCheck("GET /products/new-arrivals returns 200", async () => {
  const { status, json } = await fetchJson("/products/new-arrivals");
  assert.equal(status, 200, `Expected 200, got ${status}`);
  assert.equal(json?.success, true, "Expected success: true");
  return `${(json?.data || []).length} items`;
});

await runCheck("GET /products/trending returns 200", async () => {
  const { status, json } = await fetchJson("/products/trending");
  assert.equal(status, 200, `Expected 200, got ${status}`);
  assert.equal(json?.success, true, "Expected success: true");
  return `${(json?.data || []).length} items`;
});

await runCheck("GET /products/top-discounted returns 200", async () => {
  const { status, json } = await fetchJson("/products/top-discounted");
  assert.equal(status, 200, `Expected 200, got ${status}`);
  assert.equal(json?.success, true, "Expected success: true");
  return `${(json?.data || []).length} items`;
});

await runCheck("GET /products/search?q=bridal returns matching products", async () => {
  const { status, json } = await fetchJson("/products/search?q=bridal");
  assert.equal(status, 200, `Expected 200, got ${status}`);
  assert.equal(json?.success, true, "Expected success: true");
  const items = json?.data || json?.products || [];
  assert.ok(items.length > 0, "Expected at least 1 bridal search result");
  return `${items.length} matches`;
});

await runCheck("POST /category returns products for a category", async () => {
  assert.ok(firstCategoryId, "Skipped: no category ID available from GET /categories");
  const { status, json } = await fetchJson("/category", {
    method: "POST",
    body: JSON.stringify({ categoryId: firstCategoryId }),
  });
  assert.equal(status, 200, `Expected 200, got ${status}`);
  const items = json?.data || json?.products || [];
  assert.ok(Array.isArray(items) && items.length > 0, "Expected non-empty category products");
  return `${items.length} items in category`;
});

// 3. Auth & Security Guards
await runCheck("GET /overview blocks unauthenticated requests (401)", async () => {
  const { status } = await fetchJson("/overview");
  assert.equal(status, 401, `Expected 401 Unauthorized, got ${status}`);
  return "401 Unauthorized";
});

await runCheck("POST /auth/verify-otp rejects unknown email cleanly", async () => {
  const { status, json } = await fetchJson("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email: "qa-nonexistent@example.com", otp: "000000" }),
  });
  assert.ok([400, 404].includes(status), `Expected 400 or 404, got ${status}`);
  assert.equal(json?.success, false, "Expected success: false");
  return `HTTP ${status}`;
});

await runCheck("POST /auth/forgot-password rejects unknown email cleanly", async () => {
  const { status, json } = await fetchJson("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email: "qa-nonexistent@example.com" }),
  });
  assert.ok([400, 404].includes(status), `Expected 400 or 404, got ${status}`);
  assert.equal(json?.success, false, "Expected success: false");
  return `HTTP ${status}`;
});

// 4. Guest Checkout & Promo Code Validation
await runCheck("POST /createOrders allows guest access and validates empty items (400)", async () => {
  const { status } = await fetchJson("/createOrders", {
    method: "POST",
    body: JSON.stringify({ items: [], paymentMethod: "COD" }),
  });
  assert.equal(status, 400, `Expected 400 Bad Request (guest reachable, validation active), got ${status}`);
  return "400 Bad Request";
});

await runCheck("POST /promo-codes/validate validates empty promo code (400)", async () => {
  const { status, json } = await fetchJson("/promo-codes/validate", {
    method: "POST",
    body: JSON.stringify({ code: "", subtotal: 5000 }),
  });
  assert.equal(status, 400, `Expected 400, got ${status}`);
  assert.equal(json?.success, false, "Expected success: false");
  return "400 Bad Request";
});

// 5. AI Chat / Urdu Assistant
await runCheck("POST /chat responds to Urdu dress query with products", async () => {
  const { status, json } = await fetchJson("/chat", {
    method: "POST",
    body: JSON.stringify({ message: "bridal dress dikhao" }),
  });
  assert.equal(status, 200, `Expected 200, got ${status}`);
  assert.ok(typeof json?.message === "string" && json.message.trim().length > 0, "Expected non-empty assistant reply");
  assert.ok(Array.isArray(json?.products) && json.products.length > 0, "Expected matching products array");
  return `${json.products.length} products returned`;
});

// 6. Security NFR Checks (Password Buffer-Overflow Guard, NoSQL Sanitization, HTTP Headers)
await runCheck("Security: Rejects oversized password (>64 chars / >72 bytes) on /auth/register", async () => {
  const oversizedPassword = "A1a".repeat(200); // 600 chars
  const { status, json } = await fetchJson("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "Security Test",
      email: "qa-overflow-test@example.com",
      password: oversizedPassword,
    }),
  });
  assert.equal(status, 400, `Expected 400 Bad Request for oversized password, got ${status}`);
  assert.equal(json?.success, false, "Expected success: false");
  return "400 Rejected (600-char payload blocked)";
});

await runCheck("Security: Rejects oversized password (>64 chars / >72 bytes) on /auth/login", async () => {
  const oversizedPassword = "B".repeat(500);
  const { status, json } = await fetchJson("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "qa-overflow-test@example.com",
      password: oversizedPassword,
    }),
  });
  assert.equal(status, 400, `Expected 400 Bad Request, got ${status}`);
  assert.equal(json?.success, false, "Expected success: false");
  return "400 Rejected";
});

await runCheck("Security: Blocks NoSQL operator injection payload on /auth/login", async () => {
  const { status, json } = await fetchJson("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: { $ne: null },
      password: { $gt: "" },
    }),
  });
  assert.equal(status, 400, `Expected 400 Bad Request for NoSQL operator payload, got ${status}`);
  assert.equal(json?.success, false, "Expected success: false");
  return "400 Sanitized & Blocked";
});

await runCheck("Security: OWASP HTTP security headers present and X-Powered-By hidden", async () => {
  const res = await fetch(`${BASE_URL}/categories`);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff", "Missing X-Content-Type-Options: nosniff");
  assert.equal(res.headers.get("x-frame-options"), "DENY", "Missing X-Frame-Options: DENY");
  assert.equal(res.headers.get("x-powered-by"), null, "X-Powered-By header should be hidden");
  return "nosniff + DENY + no X-Powered-By";
});

const passed = results.filter((r) => r.status === "PASS").length;
const failed = results.filter((r) => r.status === "FAIL").length;
console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${results.length})\n`);

if (failed > 0) {
  process.exit(1);
}
