from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking_model import BookingStatus, TicketBooking
from app.models.event_model import EventListing
from app.models.user_model import UserAccount


class BookingService:
    """Handles atomic ticket bookings, seat additions, and cancellations."""

    def __init__(self, session: Session) -> None:
        self.session = session

    def book_tickets(
        self, event_id: int, user: UserAccount, tickets: int
    ) -> TicketBooking:
        """Book tickets inside a row-locked transaction to prevent overselling."""
        # Lock the target event row so concurrent buyers serialize cleanly.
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

        current_time = datetime.now(timezone.utc)
        if event_record.date_time <= current_time:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Past or already-started events cannot be booked.",
            )

        if tickets > event_record.seats_available:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Requested tickets exceed seats available.",
            )

        event_record.seats_available -= tickets
        total_price = (event_record.ticket_price * Decimal(tickets)).quantize(
            Decimal("0.01")
        )

        new_booking = TicketBooking(
            user_id=user.id,
            event_id=event_record.id,
            tickets=tickets,
            total_price=total_price,
            status=BookingStatus.CONFIRMED,
        )
        self.session.add(new_booking)
        self.session.commit()
        self.session.refresh(new_booking)
        return self._get_booking_with_event(new_booking.id)

    def add_seats(self, event_id: int, seats_to_add: int) -> EventListing:
        """Increase available seats for an event inside a row-locked transaction."""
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

        event_record.seats_available += seats_to_add
        self.session.commit()
        self.session.refresh(event_record)
        return event_record

    def list_user_bookings(self, user_id: int) -> list[TicketBooking]:
        """Return all bookings made by the given user, newest first."""
        statement = (
            select(TicketBooking)
            .options(joinedload(TicketBooking.event))
            .where(TicketBooking.user_id == user_id)
            .order_by(TicketBooking.booked_at.desc())
        )
        return list(self.session.scalars(statement).all())

    def cancel_booking(
        self, booking_id: int, current_user: UserAccount
    ) -> TicketBooking:
        """Cancel a confirmed booking owned by the user before the event starts."""
        booking_record = self.session.scalar(
            select(TicketBooking)
            .where(TicketBooking.id == booking_id)
            .with_for_update()
        )
        if booking_record is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Booking not found.",
            )

        if booking_record.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only cancel your own bookings.",
            )

        if booking_record.status == BookingStatus.CANCELLED:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This booking has already been cancelled.",
            )

        event_record = self.session.scalar(
            select(EventListing)
            .where(EventListing.id == booking_record.event_id)
            .with_for_update()
        )
        if event_record is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Associated event not found.",
            )

        if event_record.date_time <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel a booking after the event has started.",
            )

        booking_record.status = BookingStatus.CANCELLED
        event_record.seats_available += booking_record.tickets
        self.session.commit()
        return self._get_booking_with_event(booking_record.id)

    def _get_booking_with_event(self, booking_id: int) -> TicketBooking:
        """Load a booking together with its related event."""
        booking_record = self.session.scalar(
            select(TicketBooking)
            .options(joinedload(TicketBooking.event))
            .where(TicketBooking.id == booking_id)
        )
        assert booking_record is not None
        return booking_record
