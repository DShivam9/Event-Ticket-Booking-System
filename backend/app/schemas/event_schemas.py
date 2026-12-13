from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.event_model import EventCategory


class CreateEventRequest(BaseModel):
    """Payload for creating a new event listing."""

    event_code: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=200)
    venue: str = Field(min_length=2, max_length=200)
    category: EventCategory
    date_time: datetime
    ticket_price: Decimal = Field(ge=0, decimal_places=2)
    seats_available: int = Field(ge=0)


class UpdateEventRequest(BaseModel):
    """Payload for updating an existing event listing."""

    event_code: str | None = Field(default=None, min_length=2, max_length=64)
    name: str | None = Field(default=None, min_length=2, max_length=200)
    venue: str | None = Field(default=None, min_length=2, max_length=200)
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
