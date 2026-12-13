from fastapi.testclient import TestClient

from app.core.config import get_application_settings


def test_register_user_creates_standard_user_and_ignores_role_override(
    test_client: TestClient,
) -> None:
    response = test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Aarav Sharma",
            "email": "aarav@example.com",
            "password": "StrongPassword123!",
            "role": "admin",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "aarav@example.com"
    assert data["full_name"] == "Aarav Sharma"
    assert data["role"] == "user"
    assert "password" not in data
    assert "password_hash" not in data


def test_register_duplicate_email_returns_conflict(test_client: TestClient) -> None:
    payload = {
        "full_name": "Priya Patel",
        "email": "priya@example.com",
        "password": "StrongPassword123!",
    }
    first_response = test_client.post("/api/auth/register", json=payload)
    assert first_response.status_code == 201

    duplicate_response = test_client.post("/api/auth/register", json=payload)
    assert duplicate_response.status_code == 409


def test_login_returns_jwt_for_valid_credentials(test_client: TestClient) -> None:
    test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Rohan Verma",
            "email": "rohan@example.com",
            "password": "StrongPassword123!",
        },
    )

    response = test_client.post(
        "/api/auth/login",
        json={
            "email": "rohan@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "rohan@example.com"
    assert data["user"]["role"] == "user"


def test_login_rejects_invalid_password_with_unauthorized(
    test_client: TestClient,
) -> None:
    test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Neha Gupta",
            "email": "neha@example.com",
            "password": "StrongPassword123!",
        },
    )

    response = test_client.post(
        "/api/auth/login",
        json={
            "email": "neha@example.com",
            "password": "WrongPassword!",
        },
    )

    assert response.status_code == 401


def test_seeded_admin_can_login_with_configured_credentials(
    test_client: TestClient,
) -> None:
    settings = get_application_settings()

    response = test_client.post(
        "/api/auth/login",
        json={
            "email": settings.admin_email,
            "password": settings.admin_password,
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["user"]["role"] == "admin"


def test_auth_me_requires_valid_token(test_client: TestClient) -> None:
    unauthenticated = test_client.get("/api/auth/me")
    assert unauthenticated.status_code == 401

    invalid_token = test_client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert invalid_token.status_code == 401
