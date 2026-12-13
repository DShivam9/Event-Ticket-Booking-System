from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    hash_plain_password,
    verify_plain_password,
)
from app.models.user_model import UserAccount, UserRole
from app.schemas.auth_schemas import (
    AuthenticationTokenResponse,
    LoginUserRequest,
    RegisterUserRequest,
    UserProfileResponse,
)


class AuthService:
    """Handles user registration, authentication, and account lookup."""

    def __init__(self, session: Session) -> None:
        self.session = session

    def register_standard_user(self, request: RegisterUserRequest) -> UserAccount:
        """Register a new standard user account, rejecting duplicate emails."""
        normalized_email = request.email.strip().lower()
        existing_user = self.session.scalar(
            select(UserAccount).where(UserAccount.email == normalized_email)
        )
        if existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        new_user = UserAccount(
            full_name=request.full_name.strip(),
            email=normalized_email,
            password_hash=hash_plain_password(request.password),
            role=UserRole.USER,
        )
        self.session.add(new_user)
        self.session.commit()
        self.session.refresh(new_user)
        return new_user

    def authenticate_user(
        self, request: LoginUserRequest
    ) -> AuthenticationTokenResponse:
        """Verify credentials and issue a signed JWT access token."""
        normalized_email = request.email.strip().lower()
        user_account = self.session.scalar(
            select(UserAccount).where(UserAccount.email == normalized_email)
        )
        if user_account is None or not verify_plain_password(
            request.password, user_account.password_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        access_token = create_access_token(
            user_id=user_account.id,
            email=user_account.email,
            role=user_account.role.value,
        )
        return AuthenticationTokenResponse(
            access_token=access_token,
            user=UserProfileResponse.model_validate(user_account),
        )

    def get_user_by_id(self, user_id: int) -> UserAccount | None:
        """Fetch a user account by primary key."""
        return self.session.get(UserAccount, user_id)
