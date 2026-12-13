from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_application_settings


def create_application() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_application_settings()

    application = FastAPI(
        title=settings.app_name,
        version="1.0.0",
    )

    allowed_origins = [
        origin.strip()
        for origin in settings.cors_origins.split(",")
        if origin.strip()
    ]

    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/api/health", tags=["Health"])
    def check_health() -> dict[str, str]:
        """Return service health status."""
        return {"status": "ok"}

    return application


app = create_application()
