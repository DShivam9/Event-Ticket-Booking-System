from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_application_settings
from app.core.security import hash_plain_password
from app.models.user_model import UserAccount, UserRole


def seed_default_admin_user(session: Session) -> UserAccount:
    """Create the configured admin user if it does not already exist."""
    settings = get_application_settings()
    normalized_email = settings.admin_email.strip().lower()

    existing_admin = session.scalar(
        select(UserAccount).where(UserAccount.email == normalized_email)
    )
    if existing_admin is not None:
        return existing_admin

    admin_account = UserAccount(
        full_name=settings.admin_full_name,
        email=normalized_email,
        password_hash=hash_plain_password(settings.admin_password),
        role=UserRole.ADMIN,
    )
    session.add(admin_account)
    session.commit()
    session.refresh(admin_account)
    return admin_account
