from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.api.auth_routes import auth_router
from app.api.booking_routes import booking_router
from app.api.event_routes import event_router
from app.core.config import get_application_settings
from app.core.database import BaseDatabaseModel, DatabaseSessionFactory, database_engine
from app.models import booking_model, event_model, user_model  # noqa: F401
from app.services.admin_seed_service import seed_default_admin_user
from app.services.event_seed_service import seed_default_events


@asynccontextmanager
async def application_lifespan(_app: FastAPI):
    """Ensure database tables, default admin, and sample events exist on startup."""
    BaseDatabaseModel.metadata.create_all(bind=database_engine)
    with DatabaseSessionFactory() as session:
        seed_default_admin_user(session)
        seed_default_events(session)
    yield


def create_application() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_application_settings()

    application = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        lifespan=application_lifespan,
    )

    allowed_origins = [
        origin.strip()
        for origin in settings.cors_origins.split(",")
        if origin.strip()
    ]

    application.add_middleware(GZipMiddleware, minimum_size=500)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/", tags=["Health"])
    @application.get("/api/health", tags=["Health"])
    def check_health() -> dict[str, str]:
        """Return service health status."""
        return {"status": "ok"}

    application.include_router(auth_router)
    application.include_router(event_router)
    application.include_router(booking_router)

    return application


app = create_application()
