# syntax=docker/dockerfile:1
# Render / single-container build: Express serves the API and the built React app.

# ---- build React ----
FROM node:22-alpine AS web
WORKDIR /web
ENV INLINE_RUNTIME_CHUNK=false \
    GENERATE_SOURCEMAP=false
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- API + static files ----
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production \
    PORT=10000
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node backend/ ./
COPY --from=web --chown=node:node /web/build ./public
USER node
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]
