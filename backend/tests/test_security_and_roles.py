import io
import pytest
from app.services.auth import create_access_token
from datetime import timedelta

def test_security_headers_present(client):
    """Verify OWASP-recommended security headers are returned on all responses."""
    res = client.get("/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("x-xss-protection") == "1; mode=block"
    assert "strict-origin-when-cross-origin" in res.headers.get("referrer-policy", "")
    assert "geolocation=" in res.headers.get("permissions-policy", "")

def test_unauthenticated_request_rejected(client):
    """Verify accessing protected write endpoints without token returns 401."""
    res = client.post("/api/v1/interventions", json={
        "title": "Unauthorized Test",
        "department": "PHE",
        "district": "Bhopal",
        "target_category": "Water",
        "target_end_date": "2026-12-31T00:00:00"
    })
    assert res.status_code == 401

def test_invalid_jwt_token_rejected(client):
    """Verify tampering with JWT returns 401."""
    headers = {"Authorization": "Bearer invalid.corrupted.jwttoken"}
    res = client.post("/api/v1/interventions", json={
        "title": "Unauthorized Test",
        "department": "PHE",
        "district": "Bhopal",
        "target_category": "Water",
        "target_end_date": "2026-12-31T00:00:00"
    }, headers=headers)
    assert res.status_code == 401

def test_expired_jwt_token_rejected(client):
    """Verify expired token returns 401."""
    expired_token = create_access_token(
        data={"sub": "admin@govnexa.mp.gov.in", "role": "admin"},
        expires_delta=timedelta(seconds=-60)
    )
    headers = {"Authorization": f"Bearer {expired_token}"}
    res = client.post("/api/v1/interventions", json={
        "title": "Expired Token Test",
        "department": "PHE",
        "district": "Bhopal",
        "target_category": "Water",
        "target_end_date": "2026-12-31T00:00:00"
    }, headers=headers)
    assert res.status_code == 401

def test_role_authorization_analyst_cannot_create_intervention(client, analyst_token):
    """Analyst role should receive 403 Forbidden when creating an intervention."""
    headers = {"Authorization": f"Bearer {analyst_token}"}
    res = client.post("/api/v1/interventions", json={
        "title": "Analyst Intervention Attempt",
        "department": "PHE",
        "district": "Bhopal",
        "target_category": "Water Supply",
        "target_end_date": "2026-12-31T00:00:00"
    }, headers=headers)
    assert res.status_code == 403
    assert "Access forbidden" in res.json().get("detail", "")

def test_role_authorization_analyst_cannot_import_csv(client, analyst_token):
    """Analyst role cannot import CSV data (requires admin or officer)."""
    headers = {"Authorization": f"Bearer {analyst_token}"}
    dummy_csv = b"title,description,department,category,district\nT,D,Dept,Cat,Dist\n"
    files = {"file": ("test.csv", io.BytesIO(dummy_csv), "text/csv")}
    res = client.post("/api/v1/data/import-csv", files=files, headers=headers)
    assert res.status_code == 403
    assert "Access forbidden" in res.json().get("detail", "")

def test_file_upload_security_invalid_extension(client, admin_token):
    """Verify non-CSV files (e.g. .sh, .exe) are rejected with 400."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    malicious_script = b"#!/bin/bash\necho 'exploit'\n"
    files = {"file": ("exploit.sh", io.BytesIO(malicious_script), "text/plain")}
    res = client.post("/api/v1/data/import-csv", files=files, headers=headers)
    assert res.status_code == 400
    assert "Only .csv" in res.json().get("detail", "")

def test_file_upload_security_oversized_file(client, admin_token):
    """Verify files larger than 10MB are rejected with 413."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    oversized = b"x" * (10 * 1024 * 1024 + 1024)  # > 10MB
    files = {"file": ("large.csv", io.BytesIO(oversized), "text/csv")}
    res = client.post("/api/v1/data/import-csv", files=files, headers=headers)
    assert res.status_code == 413
    assert "exceeds maximum permitted size" in res.json().get("detail", "")

def test_rate_limiter_auth_endpoints(client):
    """
    Verify rate limiter middleware triggers HTTP 429 when
    burst requests exceed the 30/min threshold on auth endpoints.
    """
    hit_429 = False
    for _ in range(40):
        res = client.post("/api/v1/auth/demo-login?role=officer")
        if res.status_code == 429:
            hit_429 = True
            assert "Retry-After" in res.headers
            assert "Too many requests" in res.json().get("detail", "")
            break
    assert hit_429, "Rate limiter should enforce 429 on excessive auth requests"
