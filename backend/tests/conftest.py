import os
import shutil
os.environ.update(DATABASE_URL="sqlite:///./test.db", DEMO_MODE="true", ALLOW_UNVERIFIED="true", JWT_SECRET="test-secret-test-secret-test-secret",
                  RATE_LIMIT_PER_MINUTE="100000", UPLOAD_DIR="./test_uploads")
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app import models as m
from app.db import Base, SessionLocal, engine
from app.main import app
from app.security import hash_password


@pytest.fixture(scope="session")
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as c:  # runs startup → seeds demo catalog
        with SessionLocal() as db:
            db.add(m.User(email="admin@test.local", password_hash=hash_password("correct-horse-battery"), role="admin"))
            db.add(m.User(email="user@test.local", password_hash=hash_password("correct-horse-battery"), role="user"))
            db.commit()
        yield c
    Base.metadata.drop_all(engine)
    for leftover in ("test.db", "test.db-wal", "test.db-shm"):
        try:
            os.remove(leftover)
        except OSError:
            pass
    shutil.rmtree("test_uploads", ignore_errors=True)
