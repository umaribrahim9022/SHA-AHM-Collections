import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app.js";

let server;
let baseUrl;

const request = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text };
};

describe("ShaAhm Collections API Integration Tests", () => {
  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("GET /health returns 200 and service statuses", async () => {
    const res = await request("/health");
    assert.equal(res.status, 200);
    assert.equal(res.json?.success, true);
    assert.equal(res.json?.status, "ok");
    assert.ok(res.json?.services);
  });

  it("Auth: POST /auth/login rejects missing credentials with 400", async () => {
    const res = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "", password: "" }),
    });
    assert.equal(res.status, 400);
    assert.equal(res.json?.success, false);
  });

  it("Auth: GET /auth/me & PUT /auth/profile require login (401)", async () => {
    const me = await request("/auth/me");
    assert.equal(me.status, 401);

    const update = await request("/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ name: "Test User" }),
    });
    assert.equal(update.status, 401);
  });

  it("Auth: POST /auth/refresh-token rejects missing cookie (401)", async () => {
    const res = await request("/auth/refresh-token", { method: "POST" });
    assert.equal(res.status, 401);
  });

  it("Orders: POST /createOrders and POST /orders enforce mandatory login (401)", async () => {
    const payload = JSON.stringify({
      items: [{ productId: "507f1f77bcf86cd799439011", quantity: 1, price: 2500 }],
    });

    const r1 = await request("/createOrders", { method: "POST", body: payload });
    assert.equal(r1.status, 401);

    const r2 = await request("/orders", { method: "POST", body: payload });
    assert.equal(r2.status, 401);
  });

  it("Promo: POST /promo-codes/validate rejects empty code (400)", async () => {
    const res = await request("/promo-codes/validate", {
      method: "POST",
      body: JSON.stringify({ code: "", subtotal: 1000 }),
    });
    assert.equal(res.status, 400);
    assert.equal(res.json?.success, false);
  });

  it("Admin: protected admin endpoints reject unauthenticated requests (401)", async () => {
    const overview = await request("/overview");
    assert.equal(overview.status, 401);

    const promoCreate = await request("/promo-codes", {
      method: "POST",
      body: JSON.stringify({ code: "TEST10", discountPercent: 10 }),
    });
    assert.equal(promoCreate.status, 401);
  });

  it("Unknown route returns 404", async () => {
    const res = await request("/this-route-does-not-exist");
    assert.equal(res.status, 404);
  });
});

