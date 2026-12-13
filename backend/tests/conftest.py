from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_application_settings
from app.core.database import BaseDatabaseModel, get_database_session
from app.main import create_application
from app.services.admin_seed_service import seed_default_admin_user

settings = get_application_settings()
test_engine = create_engine(settings.test_database_url, pool_pre_ping=True)
TestSessionFactory = sessionmaker(
    bind=test_engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


@pytest.fixture(scope="session", autouse=True)
def setup_test_database_schema() -> Generator[None, None, None]:
    """Create the test database schema once per test session."""
    BaseDatabaseModel.metadata.drop_all(bind=test_engine)
    BaseDatabaseModel.metadata.create_all(bind=test_engine)
    yield
    BaseDatabaseModel.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def database_session() -> Generator[Session, None, None]:
    """Provide a clean PostgreSQL test database for each test case."""
    with test_engine.begin() as connection:
        connection.execute(
            text("TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE")
        )

    session = TestSessionFactory()
    try:
        seed_default_admin_user(session)
        yield session
    finally:
        session.close()


@pytest.fixture()
def test_client(database_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to the isolated test database."""
    application = create_application()

    def override_database_session() -> Generator[Session, None, None]:
        yield database_session

    application.dependency_overrides[get_database_session] = override_database_session
    with TestClient(application) as client:
        yield client
    application.dependency_overrides.clear()


@pytest.fixture()
def admin_auth_headers(test_client: TestClient) -> dict[str, str]:
    """Return Bearer headers for the seeded administrator account."""
    response = test_client.post(
        "/api/auth/login",
        json={
            "email": settings.admin_email,
            "password": settings.admin_password,
        },
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def user_auth_headers(test_client: TestClient) -> dict[str, str]:
    """Register and return Bearer headers for a standard user account."""
    test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Buyer",
            "email": "buyer@example.com",
            "password": "BuyerPassword123!",
        },
    )
    response = test_client.post(
        "/api/auth/login",
        json={
            "email": "buyer@example.com",
            "password": "BuyerPassword123!",
        },
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
