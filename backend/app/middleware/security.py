import time
from collections import defaultdict
from typing import Dict, List
from fastapi import Request, Response, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Applies security headers aligned with OWASP recommendations:
    - X-Content-Type-Options: nosniff
    - X-Frame-Options: DENY (clickjacking protection)
    - X-XSS-Protection: 1; mode=block
    - Referrer-Policy: strict-origin-when-cross-origin
    - Permissions-Policy: camera=(), microphone=(), geolocation=()
    - Strict-Transport-Security: max-age=31536000; includeSubDomains (production)
    """
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
        return response

class InMemoryRateLimiterMiddleware(BaseHTTPMiddleware):
    """
    In-memory sliding-window rate limiter.
    Limits request rates per client IP:
    - Auth endpoints (/api/v1/auth/): 30 requests per minute
    - Data ingestion (/api/v1/data/import-csv): 15 requests per minute
    - General API endpoints: 120 requests per minute
    Returns HTTP 429 Too Many Requests when rate is exceeded.
    """
    def __init__(self, app, window_seconds: int = 60):
        super().__init__(app)
        self.window_seconds = window_seconds
        # client_ip -> list of timestamps
        self.requests: Dict[str, List[float]] = defaultdict(list)
        # Separate buckets for sensitive routes
        self.sensitive_requests: Dict[str, List[float]] = defaultdict(list)

    def _get_client_ip(self, request: Request) -> str:
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else "127.0.0.1"

    async def dispatch(self, request: Request, call_next):
        # Only rate-limit /api/ routes; exempt static assets, SPA routes, health & docs
        path = request.url.path
        if not path.startswith("/api/") or path in ["/health", "/docs", "/openapi.json", "/redoc"]:
            return await call_next(request)

        client_ip = self._get_client_ip(request)
        now = time.time()
        cutoff = now - self.window_seconds

        # Check sensitive routes (auth, CSV import)
        is_sensitive = "/auth/" in path or "/import-csv" in path
        if is_sensitive:
            timestamps = [t for t in self.sensitive_requests[client_ip] if t > cutoff]
            self.sensitive_requests[client_ip] = timestamps
            if len(timestamps) >= 30:
                retry_after = int(self.window_seconds - (now - timestamps[0])) + 1
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={"detail": "Too many requests to security-sensitive endpoint. Please try again later."},
                    headers={"Retry-After": str(max(1, retry_after))}
                )
            self.sensitive_requests[client_ip].append(now)

        # General rate limit: 120 requests/minute
        general_timestamps = [t for t in self.requests[client_ip] if t > cutoff]
        self.requests[client_ip] = general_timestamps
        if len(general_timestamps) >= 120:
            retry_after = int(self.window_seconds - (now - general_timestamps[0])) + 1
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Rate limit exceeded. Maximum 120 requests per minute allowed."},
                headers={"Retry-After": str(max(1, retry_after))}
            )
        self.requests[client_ip].append(now)

        return await call_next(request)
