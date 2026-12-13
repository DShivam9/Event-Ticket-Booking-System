from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user_model import UserRole


class RegisterUserRequest(BaseModel):
    """Payload for registering a new user account."""

    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginUserRequest(BaseModel):
    """Payload for logging in with email and password."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserProfileResponse(BaseModel):
    """Public user profile returned by API responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    role: UserRole
    created_at: datetime


class AuthenticationTokenResponse(BaseModel):
    """JWT access token response returned on successful login."""

    access_token: str
    token_type: str = "bearer"
    user: UserProfileResponse
