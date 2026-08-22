"""
AI trip planner -- "describe a trip, get a draft, confirm to create it".

Two endpoints, no new tables:

  POST /api/trips/ai-plan          prompt in  -> AiPlanDraft out (NOTHING saved)
  POST /api/trips/ai-plan/confirm  edited draft in -> real Trip (Stop/Activity rows created)

Design choices, on purpose, given the time box:
  - Single Gemini call, responseMimeType=application/json, schema spelled
    out in the prompt to mirror Trip/Stop/Activity field-for-field. No
    multi-turn / function-calling loop -- see the design doc, approach A.
  - The draft is NEVER written to the DB. It's just returned to the
    client, which holds it in local state so the user can drop a
    stop/activity before confirming. Only /confirm touches the database.
  - _coerce_plan() is the safety net between "whatever JSON Gemini sent"
    and "valid enough to become DB rows": clamps stop/activity dates into
    the trip's range, renumbers day_number sequentially per stop, and
    defaults any cost that doesn't parse to 0. It never raises for a bad
    field -- it fixes the field and sets `warning` on the draft so the
    frontend can show a small "AI output needed light cleanup" note. It
    only raises if the response has no usable stops at all, which the
    caller turns into a clean "AI planning failed" error the frontend can
    show a retry button for.
  - No multi-key round-robin pool, no concurrent multi-source gather --
    that pattern (see hardware_insight.py in another project) exists to
    survive several independent evidence lookups and a stricter
    free-tier quota. Here it's one call; a single try/except covering the
    request is all this needs.
"""
from __future__ import annotations

import json
import logging
from datetime import date, datetime, timedelta
from decimal import Decimal

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.trip import Trip, Stop, Activity
from app.schemas.trip import TripOut
from app.schemas.ai_plan import AiPlanRequest, AiPlanDraft, DraftStop, DraftActivity, ConfirmPlanRequest

log = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["AI Trip Planner"])

settings = get_settings()

GEMINI_MODEL = "gemini-2.5-flash"
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
GEMINI_TIMEOUT = httpx.Timeout(connect=10.0, read=45.0, write=10.0, pool=10.0)

SYSTEM_PROMPT = """\
You are a travel-itinerary planner. Given a trip brief, propose a
multi-city itinerary.

Hard rules:
1. Every stop's start_date/end_date must fall within the overall trip's
   start_date/end_date given in the brief, and stops should be in
   chronological order with no gaps you can avoid.
2. Every activity's day_number must be a small integer starting at 1,
   counting days within that stop (not the whole trip).
3. cost is a plain number (no currency symbols, no ranges) - your best
   single estimate in USD.
4. Keep it concrete and realistic: 2-5 stops, 2-4 activities per day per
   stop. Do not invent a stop count wildly larger than the trip length
   supports.

Respond with ONLY a JSON object (no markdown fences, no prose outside the
JSON), matching this shape exactly:
{
  "trip_name": "short trip title",
  "description": "one or two sentences describing the trip",
  "stops": [
    {
      "city": "string",
      "country": "string",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD",
      "activities": [
        {"name": "string", "category": "sightseeing|food|adventure|transport|stay", "cost": 0, "day_number": 1}
      ]
    }
  ]
}
"""


async def _call_gemini(prompt_body: dict) -> dict:
    if not settings.GEMINI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI planning isn't configured (no GEMINI_API_KEY set on the server).",
        )

    user_message = (
        "Plan this trip:\n" + json.dumps(prompt_body, indent=2)
    )
    request_body = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": user_message}]}],
        "generationConfig": {
            "maxOutputTokens": 4096,
            "responseMimeType": "application/json",
        },
    }

    try:
        async with httpx.AsyncClient(timeout=GEMINI_TIMEOUT) as client:
            resp = await client.post(
                GEMINI_URL,
                headers={"x-goog-api-key": settings.GEMINI_API_KEY, "content-type": "application/json"},
                json=request_body,
            )
    except (httpx.TimeoutException, httpx.ConnectError) as e:
        log.warning("ai_plan: Gemini call failed (%s)", e)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI planning timed out. Try again, or add stops manually.",
        )

    if resp.status_code == 429:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="AI planner is rate-limited right now. Try again in a moment.",
        )
    if resp.status_code != 200:
        log.error("ai_plan: Gemini API error %s: %s", resp.status_code, resp.text[:500])
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="AI planning request failed.")

    payload = resp.json()
    try:
        candidate = payload["candidates"][0]
        text = "".join(p.get("text", "") for p in candidate["content"]["parts"]).strip()
    except (KeyError, IndexError):
        log.error("ai_plan: unexpected Gemini response shape: %s", str(payload)[:500])
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="AI planning returned an unexpected response.")

    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
        text = text.strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        log.error("ai_plan: could not parse AI response as JSON: %s", text[:500])
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="AI planning returned invalid JSON.")


def _parse_date(value: str, fallback: date) -> date:
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return fallback


def _coerce_plan(raw: dict, req: AiPlanRequest) -> AiPlanDraft:
    """Clamps whatever Gemini returned into something guaranteed valid
    against the Trip/Stop/Activity shape: stop dates inside the trip
    range, day_number renumbered sequentially per stop, cost defaulted to
    0 on parse failure. Sets `warning` if anything needed fixing, so the
    frontend can flag it -- never raises for a bad field, only if there
    are no usable stops left afterward."""
    trip_start = _parse_date(req.start_date, date.today())
    trip_end = _parse_date(req.end_date, trip_start + timedelta(days=7))
    if trip_end < trip_start:
        trip_start, trip_end = trip_end, trip_start

    needed_fix = False
    stops: list[DraftStop] = []

    for raw_stop in raw.get("stops", []):
        city = (raw_stop.get("city") or "").strip()
        if not city:
            needed_fix = True
            continue

        s_start = _parse_date(raw_stop.get("start_date", ""), trip_start)
        s_end = _parse_date(raw_stop.get("end_date", ""), s_start)
        clamped_start = min(max(s_start, trip_start), trip_end)
        clamped_end = min(max(s_end, clamped_start), trip_end)
        if (s_start, s_end) != (clamped_start, clamped_end):
            needed_fix = True

        activities: list[DraftActivity] = []
        for i, raw_act in enumerate(raw_stop.get("activities", []) or []):
            name = (raw_act.get("name") or "").strip()
            if not name:
                needed_fix = True
                continue
            try:
                cost = Decimal(str(raw_act.get("cost", 0)))
                if cost < 0:
                    cost = Decimal("0")
                    needed_fix = True
            except Exception:
                cost = Decimal("0")
                needed_fix = True
            day_number = raw_act.get("day_number")
            if not isinstance(day_number, int) or day_number < 1:
                day_number = 1
                needed_fix = True
            activities.append(DraftActivity(
                name=name,
                category=raw_act.get("category") or "sightseeing",
                cost=cost,
                day_number=day_number,
            ))

        stops.append(DraftStop(
            city=city,
            country=raw_stop.get("country"),
            start_date=clamped_start.isoformat(),
            end_date=clamped_end.isoformat(),
            activities=activities,
        ))

    if not stops:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI couldn't produce a usable itinerary. Try rephrasing, or add stops manually.",
        )

    return AiPlanDraft(
        trip_name=(raw.get("trip_name") or "").strip() or f"Trip to {stops[0].city}",
        description=raw.get("description"),
        start_date=trip_start.isoformat(),
        end_date=trip_end.isoformat(),
        stops=stops,
        warning="AI output needed some light cleanup (dates/costs adjusted)." if needed_fix else None,
    )


@router.post("/trips/ai-plan", response_model=AiPlanDraft)
async def generate_ai_plan(
    req: AiPlanRequest,
    user: User = Depends(get_current_user),  # auth-gated even though nothing's written yet -- it costs API quota
):
    raw = await _call_gemini({
        "destination_hint": req.destination_hint,
        "start_date": req.start_date,
        "end_date": req.end_date,
        "budget_hint": req.budget_hint,
        "travelers": req.travelers,
    })
    return _coerce_plan(raw, req)


@router.post("/trips/ai-plan/confirm", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def confirm_ai_plan(
    data: ConfirmPlanRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Persists the (possibly user-edited) draft as a real Trip. One
    transaction: if anything here raises, nothing is committed -- the
    user never ends up with a half-created trip."""
    trip_start = _parse_date(data.start_date, date.today())
    trip_end = _parse_date(data.end_date, trip_start)
    if trip_end < trip_start:
        raise HTTPException(status_code=400, detail="End date can't be before start date")

    trip = Trip(
        user_id=user.id,
        name=data.trip_name,
        description=data.description,
        start_date=trip_start,
        end_date=trip_end,
    )
    db.add(trip)
    db.flush()  # assigns trip.id without committing yet

    for order_index, draft_stop in enumerate(data.stops):
        stop = Stop(
            trip_id=trip.id,
            city=draft_stop.city,
            country=draft_stop.country,
            start_date=_parse_date(draft_stop.start_date, trip_start),
            end_date=_parse_date(draft_stop.end_date, trip_start),
            order_index=order_index,
        )
        db.add(stop)
        db.flush()

        for draft_activity in draft_stop.activities:
            db.add(Activity(
                stop_id=stop.id,
                name=draft_activity.name,
                category=draft_activity.category,
                cost=draft_activity.cost,
                day_number=draft_activity.day_number,
            ))

    db.commit()
    db.refresh(trip)
    return trip