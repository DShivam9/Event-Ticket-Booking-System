from datetime import datetime, timezone
from decimal import Decimal
from enum import Enum

from sqlalchemy import CheckConstraint, DateTime, Enum as SqlEnum, ForeignKey, Integer, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import BaseDatabaseModel


class BookingStatus(str, Enum):
    """Lifecycle states for a ticket booking."""

    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


class TicketBooking(BaseDatabaseModel):
    """Represents a user's ticket booking for an event."""

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("tickets >= 1", name="check_booking_tickets_positive"),
        CheckConstraint("total_price >= 0", name="check_booking_total_price_non_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id"), index=True, nullable=False)
    tickets: Mapped[int] = mapped_column(Integer, nullable=False)
    total_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    booked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    status: Mapped[BookingStatus] = mapped_column(
        SqlEnum(BookingStatus, name="booking_status_enum"),
        default=BookingStatus.CONFIRMED,
        nullable=False,
    )

    user = relationship("UserAccount", back_populates="bookings")
    event = relationship("EventListing", back_populates="bookings")
