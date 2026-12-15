# ─── Stage 1: install production dependencies ────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

# Copy manifests first to leverage Docker layer cache
COPY package.json package-lock.json ./

RUN npm ci --omit=dev

# ─── Stage 2: runtime image ───────────────────────────────────────────────────
FROM node:20-alpine AS runtime

WORKDIR /app

# Copy production node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY . .

# prisma.config.ts calls env("DATABASE_URL") at load time.
# Provide a dummy URL so prisma generate doesn't crash at build time.
# prisma generate only reads the schema AST — no live DB connection is made.
ARG DATABASE_URL="postgresql://postgres:postgres@postgres:5432/ecomdb"
ENV DATABASE_URL="postgresql://postgres:postgres@postgres:5432/ecomdb"


RUN npx prisma generate

# Expose the API port
EXPOSE 8000

# Use plain node in production (not nodemon)
CMD ["node", "server.js"]
