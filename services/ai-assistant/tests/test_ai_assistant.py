"""Pytest suite covering all YATRI AI Assistant intents, fallback mode, and confirmation gating."""

from fastapi.testclient import TestClient

from ai_assistant.main import app

client = TestClient(app)


def test_health_endpoint_declares_fallback_support():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "service": "ai-assistant", "fallback_supported": True}


def test_booking_intent_requires_explicit_confirmation_and_executes_once():
    res = client.post(
        "/api/v1/assistant/query",
        json={"message": "Book a bike ride to my college", "current_city": "BLR"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["fallback_used"] is True
    assert body["intent"] == "BOOK_RIDE_DRAFT"
    assert body["recommended_category"] == "BIKE"
    assert body["requires_confirmation"] is True
    assert body["draft_action"]["trip_tag"] == "CAMPUS"

    action_id = body["draft_action"]["action_id"]
    confirm_res = client.post(
        "/api/v1/assistant/confirm",
        json={"action_id": action_id, "confirmed": True},
    )
    assert confirm_res.status_code == 200
    assert confirm_res.json()["executed"] is True
    assert confirm_res.json()["status"] == "CONFIRMED_READY_FOR_EXECUTION"

    # Replaying the same confirmed action idempotently rejects with 404
    replay = client.post(
        "/api/v1/assistant/confirm",
        json={"action_id": action_id, "confirmed": True},
    )
    assert replay.status_code == 404


def test_cancellation_of_draft_action_prevents_execution():
    res = client.post(
        "/api/v1/assistant/query",
        json={"message": "Book an auto ride to Airport", "current_city": "BLR"},
    )
    assert res.status_code == 200
    action_id = res.json()["draft_action"]["action_id"]

    cancel_res = client.post(
        "/api/v1/assistant/confirm",
        json={"action_id": action_id, "confirmed": False},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["executed"] is False
    assert cancel_res.json()["status"] == "CANCELLED_BY_USER"


def test_unknown_action_id_returns_404():
    res = client.post(
        "/api/v1/assistant/confirm",
        json={"action_id": "act_missing_9999", "confirmed": True},
    )
    assert res.status_code == 404


def test_cheapest_comparison_schedule_history_policy_and_ev_intents():
    cheapest = client.post(
        "/api/v1/assistant/query",
        json={"message": "Find the cheapest ride to the railway station"},
    ).json()
    assert cheapest["recommended_category"] == "BIKE"
    assert len(cheapest["fare_comparison"]) >= 2

    compare = client.post(
        "/api/v1/assistant/query",
        json={"message": "Compare an auto and a cab"},
    ).json()
    assert compare["intent"] == "COMPARE_MODES"
    categories = [c["category"] for c in compare["fare_comparison"]]
    assert "AUTO" in categories and "MINI" in categories

    sched = client.post(
        "/api/v1/assistant/query",
        json={"message": "Schedule a ride tomorrow at 8 AM"},
    ).json()
    assert sched["intent"] == "SCHEDULE_RIDE"
    assert sched["draft_action"]["scheduled_time_local"] == "08:00"

    hist = client.post(
        "/api/v1/assistant/query",
        json={"message": "Show my previous rides"},
    ).json()
    assert hist["suggested_route"] == "/dashboard/rides"

    policy = client.post(
        "/api/v1/assistant/query",
        json={"message": "Explain my cancellation charges"},
    ).json()
    assert policy["intent"] == "POLICY_EXPLANATION"
    assert "50%" in policy["reply"]

    ev = client.post(
        "/api/v1/assistant/query",
        json={"message": "Find an electric vehicle"},
    ).json()
    assert ev["recommended_category"] == "EV"


def test_empty_or_oversized_assistant_message_rejected():
    assert client.post("/api/v1/assistant/query", json={"message": ""}).status_code == 422
    assert (
        client.post("/api/v1/assistant/query", json={"message": "a" * 1005}).status_code == 422
    )
