# syntax=docker/dockerfile:1

# ---- build React ----
FROM node:22-alpine AS build
WORKDIR /app
# No inline runtime chunk, so the strict Content-Security-Policy (script-src 'self') works
ENV INLINE_RUNTIME_CHUNK=false \
    GENERATE_SOURCEMAP=false
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- serve with nginx (unprivileged; also proxies /api -> backend) ----
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
