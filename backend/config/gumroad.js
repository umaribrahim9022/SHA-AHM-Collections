// Gumroad API config
// Docs: https://app.gumroad.com/api

const GUMROAD_ACCESS_TOKEN = process.env.GUMROAD_ACCESS_TOKEN;

if (!GUMROAD_ACCESS_TOKEN) {
  console.warn("⚠️  GUMROAD_ACCESS_TOKEN not set — Gumroad features disabled");
}

export { GUMROAD_ACCESS_TOKEN };

