# ─── Stage 1: build React/Vite app ───────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package.json only (NOT package-lock.json).
# The lock was generated on Windows and pins Windows-specific optional deps
# for rolldown/Vite (e.g. @rolldown/binding-win32-x64-msvc).
# Running a fresh `npm install` lets npm resolve the correct Linux/musl
# native binaries for this Alpine container.
COPY package.json ./

RUN npm install

# Copy the rest of the source
COPY . .

# VITE_BACKEND_URL will be injected at build time via docker-compose build args
ARG VITE_BACKEND_URL=http://localhost:8000
ARG VITE_CLOUDINARY_CLOUD_NAME=dv3yodeql
ARG VITE_CLOUDINARY_UPLOAD_PRESET=ml_default
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
ENV VITE_CLOUDINARY_CLOUD_NAME=$VITE_CLOUDINARY_CLOUD_NAME
ENV VITE_CLOUDINARY_UPLOAD_PRESET=$VITE_CLOUDINARY_UPLOAD_PRESET

RUN npm run build

# ─── Stage 2: serve with Nginx ────────────────────────────────────────────────
FROM nginx:stable-alpine AS runtime

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built files
COPY --from=builder /app/dist /usr/share/nginx/html

# Use custom nginx config (handles SPA routing)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
