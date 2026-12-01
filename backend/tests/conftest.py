import sys
import os
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.database import SessionLocal
from app.services.auth import create_access_token

@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c

@pytest.fixture(scope="session")
def admin_token():
    return create_access_token(data={"sub": "admin@govnexa.mp.gov.in", "role": "admin"})

@pytest.fixture(scope="session")
def officer_token():
    return create_access_token(data={"sub": "officer.phe@govnexa.mp.gov.in", "role": "officer"})

@pytest.fixture(scope="session")
def analyst_token():
    return create_access_token(data={"sub": "analyst.data@govnexa.mp.gov.in", "role": "analyst"})

@pytest.fixture(scope="session")
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}
