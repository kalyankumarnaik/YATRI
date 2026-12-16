"""Deterministic rule-based intent extraction and structured tool calls for YATRI AI Assistant."""

import os
import re
from typing import Any, Dict, List, Optional
from uuid import uuid4
from pydantic import BaseModel, Field


class FareCompareOption(BaseModel):
    category: str
    estimated_inr: int
    eta_minutes: int
    notes: str


class StructuredToolCall(BaseModel):
    tool_name: str
    arguments: Dict[str, Any]


class DraftBookingAction(BaseModel):
    action_id: str
    action_type: str = "CREATE_RIDE_DRAFT"
    category: str
    destination_hint: str
    scheduled_time_local: Optional[str] = None
    trip_tag: str = "STANDARD"
    requires_confirmation: bool = True


class AiAssistantResponse(BaseModel):
    intent: str
    reply: str
    provider: str
    fallback_used: bool
    recommended_category: Optional[str] = None
    suggested_route: Optional[str] = None
    fare_comparison: List[FareCompareOption] = Field(default_factory=list)
    tool_calls: List[StructuredToolCall] = Field(default_factory=list)
    draft_action: Optional[DraftBookingAction] = None
    requires_confirmation: bool = False


def parse_schedule_time_hint(text: str) -> Optional[str]:
    match = re.search(r"\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b", text.lower())
    if not match:
        return None
    hour = int(match.group(1))
    minute = int(match.group(2) or 0)
    meridiem = match.group(3)
    if meridiem == "pm" and hour < 12:
        hour += 12
    elif meridiem == "am" and hour == 12:
        hour = 0
    if 0 <= hour <= 23 and 0 <= minute <= 59:
        return f"{hour:02d}:{minute:02d}"
    return None


def evaluate_assistant_query(message: str, current_city: str = "BLR") -> AiAssistantResponse:
    q = message.strip().lower()
    llm_configured = bool(os.getenv("YATRI_LLM_API_KEY"))
    fallback_used = not llm_configured
    provider = "external-llm" if llm_configured else "rule-based-fallback"

    if "cancellation" in q or ("cancel" in q and ("charge" in q or "fee" in q or "policy" in q)):
        return AiAssistantResponse(
            intent="POLICY_EXPLANATION",
            reply=(
                "YATRI Cancellation Policy: Cancellations while searching or right after captain "
                "assignment are ₹0. If your captain is already arriving, 50% of the category fee applies; "
                "once your captain has arrived at pickup, 100% applies. No fee is charged if cancelled by the captain."
            ),
            provider=provider,
            fallback_used=fallback_used,
            suggested_route="/dashboard/rides",
            tool_calls=[
                StructuredToolCall(
                    tool_name="get_cancellation_policy",
                    arguments={"city": current_city},
                )
            ],
        )

    if "previous ride" in q or "ride history" in q or "past trip" in q or "my rides" in q:
        return AiAssistantResponse(
            intent="NAVIGATE_HISTORY",
            reply="Opening your previous trips, receipts, and quick repeat options in My Rides.",
            provider=provider,
            fallback_used=fallback_used,
            suggested_route="/dashboard/rides",
            tool_calls=[
                StructuredToolCall(tool_name="list_passenger_rides", arguments={"limit": 10})
            ],
        )

    if "electric" in q or " ev " in f" {q} " or "green ride" in q:
        return AiAssistantResponse(
            intent="ECO_EV_SEARCH",
            reply=(
                "I recommend YATRI EV for zero direct tailpipe emissions and 2x Green Reward points. "
                "Would you like me to prepare an EV booking draft?"
            ),
            provider=provider,
            fallback_used=fallback_used,
            recommended_category="EV",
            suggested_route="/dashboard/book",
            fare_comparison=[
                FareCompareOption(
                    category="EV",
                    estimated_inr=148,
                    eta_minutes=4,
                    notes="Estimated ~750g CO2e avoided vs petrol cab baseline",
                ),
                FareCompareOption(
                    category="MINI",
                    estimated_inr=138,
                    eta_minutes=4,
                    notes="Standard compact cab",
                ),
            ],
            tool_calls=[
                StructuredToolCall(
                    tool_name="estimate_fares",
                    arguments={"categories": ["EV", "MINI"], "prefer_ev": True},
                )
            ],
            draft_action=DraftBookingAction(
                action_id=f"act_{uuid4().hex[:10]}",
                category="EV",
                destination_hint="Destination from pickup selector",
                requires_confirmation=True,
            ),
            requires_confirmation=True,
        )

    if "compare" in q or ("cheapest" in q and ("railway" in q or "station" in q or "ride" in q)):
        dest = "Railway Station" if ("railway" in q or "station" in q) else "City Destination"
        trip_tag = "RAILWAY" if ("railway" in q or "station" in q) else "STANDARD"
        return AiAssistantResponse(
            intent="COMPARE_CHEAPEST" if "cheapest" in q else "COMPARE_MODES",
            reply=(
                f"For your trip to {dest}, YATRI Bike is the most affordable (~₹68), followed by "
                "YATRI Auto (~₹102) and YATRI Mini (~₹142). Select Confirm to prepare this booking."
            ),
            provider=provider,
            fallback_used=fallback_used,
            recommended_category="BIKE" if "cheapest" in q else "AUTO",
            suggested_route="/dashboard/book",
            fare_comparison=[
                FareCompareOption(category="BIKE", estimated_inr=68, eta_minutes=3, notes="Lowest fare"),
                FareCompareOption(category="AUTO", estimated_inr=102, eta_minutes=4, notes="Up to 3 seats"),
                FareCompareOption(category="MINI", estimated_inr=142, eta_minutes=5, notes="AC hatch"),
            ],
            tool_calls=[
                StructuredToolCall(
                    tool_name="compare_category_fares",
                    arguments={"destination_hint": dest, "trip_tag": trip_tag},
                )
            ],
            draft_action=DraftBookingAction(
                action_id=f"act_{uuid4().hex[:10]}",
                category="BIKE" if "cheapest" in q else "AUTO",
                destination_hint=dest,
                trip_tag=trip_tag,
                requires_confirmation=True,
            ),
            requires_confirmation=True,
        )

    if "schedule" in q or "tomorrow" in q:
        time_hint = parse_schedule_time_hint(q) or "08:00"
        return AiAssistantResponse(
            intent="SCHEDULE_RIDE",
            reply=(
                f"Prepared a scheduled ride draft for {time_hint}. Explicit confirmation is required "
                "before dispatching a captain or placing a hold."
            ),
            provider=provider,
            fallback_used=fallback_used,
            recommended_category="MINI",
            suggested_route="/dashboard/book",
            tool_calls=[
                StructuredToolCall(
                    tool_name="prepare_scheduled_ride",
                    arguments={"scheduled_time_local": time_hint, "category": "MINI"},
                )
            ],
            draft_action=DraftBookingAction(
                action_id=f"act_{uuid4().hex[:10]}",
                category="MINI",
                destination_hint="Scheduled commute destination",
                scheduled_time_local=time_hint,
                requires_confirmation=True,
            ),
            requires_confirmation=True,
        )

    if "bike" in q or "college" in q or "book" in q or "campus" in q:
        category = "BIKE" if "bike" in q else "CAMPUS" if "college" in q or "campus" in q else "MINI"
        trip_tag = "CAMPUS" if ("college" in q or "campus" in q) else "STANDARD"
        dest = "College Campus" if trip_tag == "CAMPUS" else "Selected Destination"
        return AiAssistantResponse(
            intent="BOOK_RIDE_DRAFT",
            reply=(
                f"Drafted a {category} ride to {dest}. Please review the fare estimate and confirm "
                "explicitly before any booking or payment is executed."
            ),
            provider=provider,
            fallback_used=fallback_used,
            recommended_category=category,
            suggested_route="/dashboard/book",
            tool_calls=[
                StructuredToolCall(
                    tool_name="prepare_ride_booking",
                    arguments={"category": category, "trip_tag": trip_tag, "destination_hint": dest},
                )
            ],
            draft_action=DraftBookingAction(
                action_id=f"act_{uuid4().hex[:10]}",
                category=category,
                destination_hint=dest,
                trip_tag=trip_tag,
                requires_confirmation=True,
            ),
            requires_confirmation=True,
        )

    return AiAssistantResponse(
        intent="GENERAL_ASSIST",
        reply=(
            "Ask me to compare Bike, Auto, Mini, or EV fares, schedule tomorrow's commute, "
            "open your ride history, or explain YATRI cancellation rules."
        ),
        provider=provider,
        fallback_used=fallback_used,
        suggested_route="/dashboard/book",
    )
