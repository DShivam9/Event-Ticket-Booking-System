from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.auth_dependencies import get_current_authenticated_user, require_admin_user
from app.core.database import get_database_session
from app.models.user_model import UserAccount
from app.schemas.booking_schemas import (
    AddSeatsRequest,
    BookTicketsRequest,
    BookingResponse,
)
from app.schemas.event_schemas import EventResponse
from app.services.booking_service import BookingService

booking_router = APIRouter(prefix="/api", tags=["Bookings"])


@booking_router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    request: BookTicketsRequest,
    current_user: UserAccount = Depends(get_current_authenticated_user),
    session: Session = Depends(get_database_session),
) -> BookingResponse:
    """Book tickets for an upcoming event."""
    booking = BookingService(session).book_tickets(
        event_id=event_id,
        user=current_user,
        tickets=request.tickets,
    )
    return BookingResponse.model_validate(booking)


@booking_router.post(
    "/events/{event_id}/add-seats",
    response_model=EventResponse,
)
def add_event_seats(
    event_id: int,
    request: AddSeatsRequest,
    _admin_user: UserAccount = Depends(require_admin_user),
    session: Session = Depends(get_database_session),
) -> EventResponse:
    """Add seats to an event (Admin only)."""
    updated_event = BookingService(session).add_seats(
        event_id=event_id,
        seats_to_add=request.seats,
    )
    return EventResponse.model_validate(updated_event)


@booking_router.get("/bookings/me", response_model=list[BookingResponse])
def list_my_bookings(
    current_user: UserAccount = Depends(get_current_authenticated_user),
    session: Session = Depends(get_database_session),
) -> list[BookingResponse]:
    """Return all bookings for the logged-in user."""
    bookings = BookingService(session).list_user_bookings(current_user.id)
    return [BookingResponse.model_validate(booking) for booking in bookings]


@booking_router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
)
def cancel_my_booking(
    booking_id: int,
    current_user: UserAccount = Depends(get_current_authenticated_user),
    session: Session = Depends(get_database_session),
) -> BookingResponse:
    """Cancel one of the logged-in user's bookings and restore seats."""
    cancelled_booking = BookingService(session).cancel_booking(
        booking_id=booking_id,
        current_user=current_user,
    )
    return BookingResponse.model_validate(cancelled_booking)
