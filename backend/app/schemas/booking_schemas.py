from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StrictInt

from app.models.booking_model import BookingStatus
from app.schemas.event_schemas import EventResponse


class BookTicketsRequest(BaseModel):
    """Payload for booking one or more tickets for an event."""

    tickets: StrictInt = Field(ge=1)


class AddSeatsRequest(BaseModel):
    """Payload for adding seats to an existing event."""

    seats: StrictInt = Field(ge=1)


class BookingResponse(BaseModel):
    """Public representation of a user's ticket booking."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus
    event: EventResponse
