from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.auth_dependencies import get_current_authenticated_user, require_admin_user
from app.core.database import get_database_session
from app.models.event_model import EventCategory
from app.models.user_model import UserAccount
from app.schemas.event_schemas import (
    CreateEventRequest,
    EventResponse,
    UpdateEventRequest,
)
from app.services.event_service import EventService

event_router = APIRouter(prefix="/api/events", tags=["Events"])


@event_router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    request: CreateEventRequest,
    _admin_user: UserAccount = Depends(require_admin_user),
    session: Session = Depends(get_database_session),
) -> EventResponse:
    """Create a new event (Admin only)."""
    created_event = EventService(session).create_event(request)
    return EventResponse.model_validate(created_event)


@event_router.get("", response_model=list[EventResponse])
def list_upcoming_events(
    _current_user: UserAccount = Depends(get_current_authenticated_user),
    session: Session = Depends(get_database_session),
) -> list[EventResponse]:
    """List all upcoming events (Protected)."""
    events = EventService(session).list_upcoming_events()
    return [EventResponse.model_validate(event) for event in events]


@event_router.get("/search", response_model=list[EventResponse])
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: EventCategory | None = None,
    min_date: datetime | None = None,
    max_date: datetime | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    _current_user: UserAccount = Depends(get_current_authenticated_user),
    session: Session = Depends(get_database_session),
) -> list[EventResponse]:
    """Search events by name, venue, category, date range, or price range (Protected)."""
    events = EventService(session).search_events(
        name=name,
        venue=venue,
        category=category,
        min_date=min_date,
        max_date=max_date,
        min_price=min_price,
        max_price=max_price,
    )
    return [EventResponse.model_validate(event) for event in events]


@event_router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    request: UpdateEventRequest,
    _admin_user: UserAccount = Depends(require_admin_user),
    session: Session = Depends(get_database_session),
) -> EventResponse:
    """Update an existing event's details (Admin only)."""
    updated_event = EventService(session).update_event(event_id, request)
    return EventResponse.model_validate(updated_event)


@event_router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    _admin_user: UserAccount = Depends(require_admin_user),
    session: Session = Depends(get_database_session),
) -> Response:
    """Delete an event if it has no confirmed bookings (Admin only)."""
    EventService(session).delete_event(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
