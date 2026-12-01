# Multi-stage Dockerfile for GOVNEXA (Google Cloud Run Production Ready)
# Stage 1: Build modern frontend SPA bundle
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --legacy-peer-deps
COPY frontend/ ./
RUN npm run build

# Stage 2: Production Python runtime
FROM python:3.11-slim AS production
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080 \
    HOST=0.0.0.0 \
    ENVIRONMENT=production

# Install curl for health checking
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-privileged security user
RUN groupadd -g 10001 govnexa && \
    useradd -u 10001 -g govnexa -s /bin/sh -m govnexa

# Install Python requirements
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend application, optional database seed file, and built frontend SPA
COPY backend/ ./backend/
COPY govnexa.db* ./
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Set ownership to non-root user
RUN chown -R govnexa:govnexa /app

USER govnexa

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://127.0.0.1:${PORT:-8080}/health || exit 1

# Run with Uvicorn
CMD ["python", "backend/run.py"]
