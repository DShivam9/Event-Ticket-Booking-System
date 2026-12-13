from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.models.event_model import EventCategory, EventListing
from app.models.user_model import UserAccount
from tests.conftest import TestSessionFactory


def create_sample_event(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    event_code: str = "BOOK-101",
    days_from_now: int = 5,
    ticket_price: str = "500.00",
    seats_available: int = 10,
) -> dict:
    event_time = datetime.now(timezone.utc) + timedelta(days=days_from_now)
    response = test_client.post(
        "/api/events",
        json={
            "event_code": event_code,
            "name": "Coldplay Mumbai",
            "venue": "DY Patil Stadium",
            "category": "concert",
            "date_time": event_time.isoformat(),
            "ticket_price": ticket_price,
            "seats_available": seats_available,
        },
        headers=admin_auth_headers,
    )
    assert response.status_code == 201
    return response.json()


def test_book_tickets_decrements_seats_and_snapshots_total_price(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    event = create_sample_event(
        test_client,
        admin_auth_headers,
        ticket_price="1200.00",
        seats_available=10,
    )

    book_response = test_client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=user_auth_headers,
    )
    assert book_response.status_code == 201
    booking = book_response.json()
    assert booking["tickets"] == 3
    assert booking["total_price"] == "3600.00"
    assert booking["status"] == "confirmed"

    # Price change after booking should not affect existing booking snapshot
    test_client.put(
        f"/api/events/{event['id']}",
        json={"ticket_price": "2000.00"},
        headers=admin_auth_headers,
    )

    my_bookings = test_client.get("/api/bookings/me", headers=user_auth_headers)
    assert my_bookings.status_code == 200
    assert len(my_bookings.json()) == 1
    assert my_bookings.json()[0]["total_price"] == "3600.00"
    assert my_bookings.json()[0]["event"]["seats_available"] == 7


def test_book_tickets_rejects_invalid_counts_without_changing_seats(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    event = create_sample_event(
        test_client,
        admin_auth_headers,
        event_code="VAL-01",
        seats_available=4,
    )

    for bad_payload in [{"tickets": 0}, {"tickets": -2}, {"tickets": 1.5}]:
        response = test_client.post(
            f"/api/events/{event['id']}/book",
            json=bad_payload,
            headers=user_auth_headers,
        )
        assert response.status_code == 422

    too_many = test_client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 5},
        headers=user_auth_headers,
    )
    assert too_many.status_code == 409

    events_list = test_client.get("/api/events", headers=user_auth_headers).json()
    assert events_list[0]["seats_available"] == 4


def test_cannot_book_past_event(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    past_event = create_sample_event(
        test_client,
        admin_auth_headers,
        event_code="PAST-BOOK",
        days_from_now=-1,
        seats_available=20,
    )

    response = test_client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 1},
        headers=user_auth_headers,
    )
    assert response.status_code == 400


def test_admin_can_add_seats_and_standard_user_cannot(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    event = create_sample_event(
        test_client,
        admin_auth_headers,
        event_code="SEATS-01",
        seats_available=10,
    )

    user_attempt = test_client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 50},
        headers=user_auth_headers,
    )
    assert user_attempt.status_code == 403

    admin_attempt = test_client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 50},
        headers=admin_auth_headers,
    )
    assert admin_attempt.status_code == 200
    assert admin_attempt.json()["seats_available"] == 60


def test_cancel_booking_enforces_owner_deadline_and_single_cancel(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
) -> None:
    event = create_sample_event(
        test_client,
        admin_auth_headers,
        event_code="CANCEL-01",
        seats_available=10,
    )
    booking = test_client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=user_auth_headers,
    ).json()

    # Delete blocked while confirmed booking exists
    delete_blocked = test_client.delete(
        f"/api/events/{event['id']}",
        headers=admin_auth_headers,
    )
    assert delete_blocked.status_code == 409

    # Register second user who must not be able to cancel first user's booking
    test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Other User",
            "email": "other@example.com",
            "password": "OtherPassword123!",
        },
    )
    other_token = test_client.post(
        "/api/auth/login",
        json={"email": "other@example.com", "password": "OtherPassword123!"},
    ).json()["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}

    forbidden_cancel = test_client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=other_headers,
    )
    assert forbidden_cancel.status_code == 403

    # Owner cancels booking -> seats restored
    cancel_response = test_client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_auth_headers,
    )
    assert cancel_response.status_code == 200
    assert cancel_response.json()["status"] == "cancelled"

    events_list = test_client.get("/api/events", headers=user_auth_headers).json()
    assert events_list[0]["seats_available"] == 10

    # Cannot cancel twice
    second_cancel = test_client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_auth_headers,
    )
    assert second_cancel.status_code == 409


def test_concurrent_booking_for_last_seat_allows_only_one_winner(
    test_client: TestClient,
    admin_auth_headers: dict[str, str],
    user_auth_headers: dict[str, str],
    database_session,
) -> None:
    from app.services.booking_service import BookingService

    event = create_sample_event(
        test_client,
        admin_auth_headers,
        event_code="RACE-01",
        seats_available=1,
    )
    buyer_user = database_session.query(UserAccount).filter_by(email="buyer@example.com").one()
    event_id = event["id"]
    buyer_id = buyer_user.id

    def attempt_book() -> str:
        with TestSessionFactory() as thread_session:
            thread_user = thread_session.get(UserAccount, buyer_id)
            try:
                BookingService(thread_session).book_tickets(
                    event_id=event_id,
                    user=thread_user,
                    tickets=1,
                )
                return "success"
            except Exception:
                return "rejected"

    with ThreadPoolExecutor(max_workers=2) as pool:
        outcomes = list(pool.map(lambda _: attempt_book(), range(2)))

    assert sorted(outcomes) == ["rejected", "success"]

    database_session.expire_all()
    refreshed_event = database_session.get(EventListing, event_id)
    assert refreshed_event is not None
    assert refreshed_event.seats_available == 0
