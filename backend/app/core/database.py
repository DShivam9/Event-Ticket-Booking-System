from collections.abc import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_application_settings


class BaseDatabaseModel(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


def normalize_database_url(raw_url: str) -> str:
    """Ensure SQLAlchemy uses the psycopg3 driver for standard Postgres URIs."""
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql+psycopg://", 1)
    if raw_url.startswith("postgresql://"):
        return raw_url.replace("postgresql://", "postgresql+psycopg://", 1)
    return raw_url


settings = get_application_settings()
database_engine = create_engine(
    normalize_database_url(settings.database_url),
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    # Disable psycopg3 prepared statements for Supabase/PgBouncer transaction poolers.
    connect_args={"prepare_threshold": None},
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
