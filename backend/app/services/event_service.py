from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from app.models.booking_model import BookingStatus, TicketBooking
from app.models.event_model import EventCategory, EventListing
from app.schemas.event_schemas import CreateEventRequest, UpdateEventRequest


class EventService:
    """Handles creation, querying, updating, and safe deletion of events."""

    def __init__(self, session: Session) -> None:
        self.session = session

    def create_event(self, request: CreateEventRequest) -> EventListing:
        """Create a new event after verifying the event code is unique."""
        normalized_code = request.event_code.strip().upper()
        self._ensure_unique_event_code(normalized_code)

        new_event = EventListing(
            event_code=normalized_code,
            name=request.name.strip(),
            venue=request.venue.strip(),
            category=request.category,
            date_time=request.date_time,
            ticket_price=request.ticket_price,
            seats_available=request.seats_available,
        )
        self.session.add(new_event)
        self.session.commit()
        self.session.refresh(new_event)
        return new_event

    def list_upcoming_events(self) -> list[EventListing]:
        """Return all events whose start time is still in the future."""
        current_time = datetime.now(timezone.utc)
        statement = (
            select(EventListing)
            .where(EventListing.date_time > current_time)
            .order_by(EventListing.date_time.asc())
        )
        return list(self.session.scalars(statement).all())

    def search_events(
        self,
        name: str | None = None,
        venue: str | None = None,
        category: EventCategory | None = None,
        min_date: datetime | None = None,
        max_date: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
    ) -> list[EventListing]:
        """Search across all events (including past events) using optional filters."""
        if min_price is not None and max_price is not None and min_price > max_price:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Minimum price cannot exceed maximum price.",
            )
        if min_date is not None and max_date is not None and min_date > max_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Start date cannot be after end date.",
            )

        statement = self._build_search_query(
            name=name,
            venue=venue,
            category=category,
            min_date=min_date,
            max_date=max_date,
            min_price=min_price,
            max_price=max_price,
        )
        return list(self.session.scalars(statement).all())

    def update_event(
        self, event_id: int, request: UpdateEventRequest
    ) -> EventListing:
        """Update an existing event, enforcing unique event codes."""
        event_record = self.get_event_or_404(event_id)
        update_fields = request.model_dump(exclude_unset=True)

        if "event_code" in update_fields and update_fields["event_code"] is not None:
            normalized_code = update_fields["event_code"].strip().upper()
            self._ensure_unique_event_code(normalized_code, exclude_event_id=event_id)
            update_fields["event_code"] = normalized_code

        for field_name, field_value in update_fields.items():
            if isinstance(field_value, str):
                field_value = field_value.strip()
            setattr(event_record, field_name, field_value)

        self.session.commit()
        self.session.refresh(event_record)
        return event_record

    def delete_event(self, event_id: int) -> None:
        """Delete an event only if it has no confirmed bookings."""
        # Lock event row so a concurrent booking cannot slip in before delete.
        event_record = self.session.scalar(
            select(EventListing)
            .where(EventListing.id == event_id)
            .with_for_update()
        )
        if event_record is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found.",
            )

        has_confirmed_booking = self.session.scalar(
            select(TicketBooking.id).where(
                TicketBooking.event_id == event_id,
                TicketBooking.status == BookingStatus.CONFIRMED,
            )
        )
        if has_confirmed_booking is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot delete an event that has confirmed bookings.",
            )

        self.session.delete(event_record)
        self.session.commit()

    def get_event_or_404(self, event_id: int) -> EventListing:
        """Fetch an event by ID or raise 404 Not Found."""
        event_record = self.session.get(EventListing, event_id)
        if event_record is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found.",
            )
        return event_record

    def _ensure_unique_event_code(
        self, event_code: str, exclude_event_id: int | None = None
    ) -> None:
        """Raise 409 Conflict if another event already uses the given code."""
        statement = select(EventListing).where(EventListing.event_code == event_code)
        if exclude_event_id is not None:
            statement = statement.where(EventListing.id != exclude_event_id)

        existing_event = self.session.scalar(statement)
        if existing_event is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Event code '{event_code}' already exists.",
            )

    def _build_search_query(
        self,
        name: str | None,
        venue: str | None,
        category: EventCategory | None,
        min_date: datetime | None,
        max_date: datetime | None,
        min_price: Decimal | None,
        max_price: Decimal | None,
    ) -> Select[tuple[EventListing]]:
        """Construct a filtered SQLAlchemy select statement for event search."""
        statement = select(EventListing)

        if name:
            statement = statement.where(EventListing.name.ilike(f"%{name.strip()}%"))
        if venue:
            statement = statement.where(EventListing.venue.ilike(f"%{venue.strip()}%"))
        if category is not None:
            statement = statement.where(EventListing.category == category)
        if min_date is not None:
            statement = statement.where(EventListing.date_time >= min_date)
        if max_date is not None:
            statement = statement.where(EventListing.date_time <= max_date)
        if min_price is not None:
            statement = statement.where(EventListing.ticket_price >= min_price)
        if max_price is not None:
            statement = statement.where(EventListing.ticket_price <= max_price)

        return statement.order_by(EventListing.date_time.asc())
