from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.event_model import EventCategory, EventListing


def seed_default_events(session: Session) -> list[EventListing]:
    """Seed sample upcoming events across all categories if the events table is empty."""
    existing_count = session.scalar(select(func.count()).select_from(EventListing))
    if existing_count and existing_count > 0:
        return []

    now_utc = datetime.now(timezone.utc)
    default_events = [
        EventListing(
            event_code="CONCERT-01",
            name="Arijit Singh Live in Concert",
            venue="DY Patil Stadium, Mumbai",
            category=EventCategory.CONCERT,
            date_time=now_utc + timedelta(days=14, hours=2),
            ticket_price=Decimal("2499.00"),
            seats_available=50,
        ),
        EventListing(
            event_code="CONF-01",
            name="PyConf India 2026",
            venue="Bengaluru Convention Centre",
            category=EventCategory.CONFERENCE,
            date_time=now_utc + timedelta(days=21),
            ticket_price=Decimal("1499.00"),
            seats_available=120,
        ),
        EventListing(
            event_code="SPORT-01",
            name="Mumbai vs Chennai T20 Clash",
            venue="Wankhede Stadium, Mumbai",
            category=EventCategory.SPORTS,
            date_time=now_utc + timedelta(days=7, hours=4),
            ticket_price=Decimal("3200.00"),
            seats_available=8,
        ),
        EventListing(
            event_code="THEATRE-01",
            name="Mughal-e-Azam: The Musical",
            venue="NCPA Tata Theatre, Mumbai",
            category=EventCategory.THEATRE,
            date_time=now_utc + timedelta(days=10, hours=1),
            ticket_price=Decimal("1850.00"),
            seats_available=35,
        ),
        EventListing(
            event_code="OTHER-01",
            name="Design Systems & AI Workshop",
            venue="India Habitat Centre, New Delhi",
            category=EventCategory.OTHER,
            date_time=now_utc + timedelta(days=18),
            ticket_price=Decimal("999.00"),
            seats_available=25,
        ),
        EventListing(
            event_code="CONCERT-02",
            name="Prateek Kuhad Silhouettes Tour",
            venue="JLN Stadium, New Delhi",
            category=EventCategory.CONCERT,
            date_time=now_utc + timedelta(days=25, hours=3),
            ticket_price=Decimal("1799.00"),
            seats_available=0,
        ),
    ]

    session.add_all(default_events)
    session.commit()
    return default_events
