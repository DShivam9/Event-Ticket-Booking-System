from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.auth_dependencies import get_current_authenticated_user
from app.core.database import get_database_session
from app.models.user_model import UserAccount
from app.schemas.auth_schemas import (
    AuthenticationTokenResponse,
    LoginUserRequest,
    RegisterUserRequest,
    UserProfileResponse,
)
from app.services.auth_service import AuthService

auth_router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@auth_router.post(
    "/register",
    response_model=UserProfileResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    request: RegisterUserRequest,
    session: Session = Depends(get_database_session),
) -> UserProfileResponse:
    """Register a new standard user account."""
    created_user = AuthService(session).register_standard_user(request)
    return UserProfileResponse.model_validate(created_user)


@auth_router.post("/login", response_model=AuthenticationTokenResponse)
def login_user(
    request: LoginUserRequest,
    session: Session = Depends(get_database_session),
) -> AuthenticationTokenResponse:
    """Authenticate a user and return a JWT access token."""
    return AuthService(session).authenticate_user(request)


@auth_router.get("/me", response_model=UserProfileResponse)
def get_my_profile(
    current_user: UserAccount = Depends(get_current_authenticated_user),
) -> UserProfileResponse:
    """Return the profile of the currently logged-in user."""
    return UserProfileResponse.model_validate(current_user)
