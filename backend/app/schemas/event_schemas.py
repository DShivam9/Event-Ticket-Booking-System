from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.models.event_model import EventCategory

CleanCodeString = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=2, max_length=64)
]
CleanTextString = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=2, max_length=200)
]


class CreateEventRequest(BaseModel):
    """Payload for creating a new event listing."""

    event_code: CleanCodeString
    name: CleanTextString
    venue: CleanTextString
    category: EventCategory
    date_time: datetime
    ticket_price: Decimal = Field(ge=0, decimal_places=2)
    seats_available: int = Field(ge=0)


class UpdateEventRequest(BaseModel):
    """Payload for updating an existing event listing."""

    event_code: CleanCodeString | None = None
    name: CleanTextString | None = None
    venue: CleanTextString | None = None
    category: EventCategory | None = None
    date_time: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    seats_available: int | None = Field(default=None, ge=0)


class EventResponse(BaseModel):
    """Public event representation returned by API responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: EventCategory
    date_time: datetime
    ticket_price: Decimal
    seats_available: int
    created_at: datetime
    updated_at: datetime
