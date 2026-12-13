from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWTError
from sqlalchemy.orm import Session

from app.core.database import get_database_session
from app.core.security import decode_access_token
from app.models.user_model import UserAccount, UserRole
from app.services.auth_service import AuthService

bearer_security_scheme = HTTPBearer(auto_error=False)


def get_current_authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_security_scheme),
    session: Session = Depends(get_database_session),
) -> UserAccount:
    """Resolve and validate the currently authenticated user from a Bearer JWT."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
        )

    try:
        token_payload = decode_access_token(credentials.credentials)
        subject_user_id = int(token_payload.get("sub", ""))
    except (PyJWTError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc

    user_account = AuthService(session).get_user_by_id(subject_user_id)
    if user_account is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated user account no longer exists.",
        )

    return user_account


def require_admin_user(
    current_user: UserAccount = Depends(get_current_authenticated_user),
) -> UserAccount:
    """Ensure the authenticated user has administrator privileges."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access is required for this action.",
        )
    return current_user
