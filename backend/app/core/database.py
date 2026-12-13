from collections.abc import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_application_settings


class BaseDatabaseModel(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


settings = get_application_settings()
database_engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)
DatabaseSessionFactory = sessionmaker(
    bind=database_engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


def get_database_session() -> Generator[Session, None, None]:
    """Yield a database session and ensure it closes after the request."""
    session = DatabaseSessionFactory()
    try:
        yield session
    finally:
        session.close()
