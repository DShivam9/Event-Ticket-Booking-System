from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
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


@pytest.fixture()
def database_session() -> Generator[Session, None, None]:
    """Provide a clean PostgreSQL test database for each test case."""
    BaseDatabaseModel.metadata.drop_all(bind=test_engine)
    BaseDatabaseModel.metadata.create_all(bind=test_engine)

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
