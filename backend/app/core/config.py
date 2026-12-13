from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class ApplicationSettings(BaseSettings):
    """Central configuration loaded from environment variables."""

    app_name: str = "Event Ticket Booking System"
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/event_ticket_booking"
    test_database_url: str = (
        "postgresql+psycopg://postgres:postgres@localhost:5432/event_ticket_booking_test"
    )
    jwt_secret_key: str = "replace-with-a-strong-random-secret-key"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 1440
    cors_origins: str = "http://localhost:5173"

    admin_full_name: str = "System Admin"
    admin_email: str = "admin@eventbooking.local"
    admin_password: str = "AdminPassword123!"

    model_config = SettingsConfigDict(
        env_file="../.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_application_settings() -> ApplicationSettings:
    """Return cached application settings instance."""
    return ApplicationSettings()
