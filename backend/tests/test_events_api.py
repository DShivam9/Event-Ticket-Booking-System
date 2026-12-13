from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def build_event_payload(
    event_code: str = "EVT-101",
    name: str = "Arijit Singh Live",
    venue: str = "DY Patil Stadium",
    category: str = "concert",
    days_from_now: int = 10,
    ticket_price: str = "2499.00",
    seats_available: int = 100,
) -> dict:
    """Create a valid event request payload relative to current UTC time."""
    event_time = datetime.now(timezone.utc) + timedelta(days=days_from_now)
    return {
        "event_code": event_code,
        "name": name,
        "venue": venue,
        "category": category,
        "date_time": event_time.isoformat(),
        "ticket_price": ticket_price,
        "seats_available": seats_available,
    }


def test_events_endpoints_require_authentication(test_client: TestClient) -> None:
    assert test_client.get("/api/events").status_code == 401
    assert test_client.get("/api/events/search").status_code == 401
    assert test_client.post("/api/events", json=build_event_payload()).status_code == 401


def test_standard_user_cannot_create_update_or_delete_events(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    create_as_user = test_client.post(
        "/api/events",
        json=build_event_payload(),
        headers=user_auth_headers,
    )
    assert create_as_user.status_code == 403

    create_as_admin = test_client.post(
        "/api/events",
        json=build_event_payload(),
        headers=admin_auth_headers,
    )
    assert create_as_admin.status_code == 201
    event_id = create_as_admin.json()["id"]

    update_as_user = test_client.put(
        f"/api/events/{event_id}",
        json={"name": "Unauthorized Edit"},
        headers=user_auth_headers,
    )
    assert update_as_user.status_code == 403

    delete_as_user = test_client.delete(
        f"/api/events/{event_id}",
        headers=user_auth_headers,
    )
    assert delete_as_user.status_code == 403


def test_admin_create_event_rejects_duplicate_event_code(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
) -> None:
    first_response = test_client.post(
        "/api/events",
        json=build_event_payload(event_code="UNIQ-01"),
        headers=admin_auth_headers,
    )
    assert first_response.status_code == 201

    duplicate_response = test_client.post(
        "/api/events",
        json=build_event_payload(event_code="UNIQ-01", name="Other Event"),
        headers=admin_auth_headers,
    )
    assert duplicate_response.status_code == 409


def test_get_upcoming_events_excludes_past_events(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    test_client.post(
        "/api/events",
        json=build_event_payload(event_code="PAST-01", name="Old Show", days_from_now=-2),
        headers=admin_auth_headers,
    )
    test_client.post(
        "/api/events",
        json=build_event_payload(event_code="FUTURE-01", name="Future Show", days_from_now=5),
        headers=admin_auth_headers,
    )

    response = test_client.get("/api/events", headers=user_auth_headers)
    assert response.status_code == 200
    events = response.json()
    assert len(events) == 1
    assert events[0]["event_code"] == "FUTURE-01"


def test_search_events_filters_by_fields_and_includes_past_events(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    test_client.post(
        "/api/events",
        json=build_event_payload(
            event_code="CON-1",
            name="Indie Rock Night",
            venue="Mumbai Arena",
            category="concert",
            days_from_now=7,
            ticket_price="1500.00",
        ),
        headers=admin_auth_headers,
    )
    test_client.post(
        "/api/events",
        json=build_event_payload(
            event_code="TECH-1",
            name="PyConf India",
            venue="Bengaluru Center",
            category="conference",
            days_from_now=-3,
            ticket_price="3500.00",
        ),
        headers=admin_auth_headers,
    )

    by_category = test_client.get(
        "/api/events/search?category=conference",
        headers=user_auth_headers,
    )
    assert by_category.status_code == 200
    assert len(by_category.json()) == 1
    assert by_category.json()[0]["event_code"] == "TECH-1"

    by_price_and_venue = test_client.get(
        "/api/events/search?venue=Mumbai&min_price=1000&max_price=2000",
        headers=user_auth_headers,
    )
    assert by_price_and_venue.status_code == 200
    assert len(by_price_and_venue.json()) == 1
    assert by_price_and_venue.json()[0]["event_code"] == "CON-1"


def test_admin_update_and_delete_event(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
) -> None:
    event_a = test_client.post(
        "/api/events",
        json=build_event_payload(event_code="UPD-A"),
        headers=admin_auth_headers,
    ).json()
    test_client.post(
        "/api/events",
        json=build_event_payload(event_code="UPD-B"),
        headers=admin_auth_headers,
    )

    conflict_update = test_client.put(
        f"/api/events/{event_a['id']}",
        json={"event_code": "UPD-B"},
        headers=admin_auth_headers,
    )
    assert conflict_update.status_code == 409

    valid_update = test_client.put(
        f"/api/events/{event_a['id']}",
        json={"name": "Updated Concert Name", "ticket_price": "2999.00"},
        headers=admin_auth_headers,
    )
    assert valid_update.status_code == 200
    assert valid_update.json()["name"] == "Updated Concert Name"

    delete_response = test_client.delete(
        f"/api/events/{event_a['id']}",
        headers=admin_auth_headers,
    )
    assert delete_response.status_code == 204


def test_create_event_rejects_whitespace_only_fields(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
) -> None:
    response = test_client.post(
        "/api/events",
        json=build_event_payload(event_code="   ", name="   ", venue="  "),
        headers=admin_auth_headers,
    )
    assert response.status_code == 422


def test_search_events_rejects_inverted_price_range(
    test_client: TestClient,
    user_auth_headers: dict[str, str],
) -> None:
    response = test_client.get(
        "/api/events/search?min_price=5000&max_price=1000",
        headers=user_auth_headers,
    )
    assert response.status_code == 400


def test_seed_default_events_creates_all_categories_once(database_session) -> None:
    from app.services.event_seed_service import seed_default_events

    first_seed = seed_default_events(database_session)
    assert len(first_seed) == 6
    categories = {event.category.value for event in first_seed}
    assert categories == {"concert", "conference", "sports", "theatre", "other"}

    second_seed = seed_default_events(database_session)
    assert second_seed == []
