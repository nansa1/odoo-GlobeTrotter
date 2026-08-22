"""
Request/response shapes for the AI trip-planner flow.

Two steps, two schemas: PromptRequest -> AiPlanDraft (nothing saved yet),
then the user edits the draft client-side and sends it back as
ConfirmPlanRequest -> TripOut (this is where rows actually get created).
Deliberately its own tiny models here instead of reusing StopCreate /
ActivityCreate from schemas/trip.py -- the AI draft doesn't have real
stop_id/trip_id yet, and cost coercion needs to be lenient (Gemini may
send "50" or 50.0) in a way we don't want real API inputs to be.
"""
from decimal import Decimal, InvalidOperation

from pydantic import BaseModel, Field, field_validator


class AiPlanRequest(BaseModel):
    destination_hint: str = Field(min_length=1, max_length=300)  # e.g. "Japan, 10 days, food + culture"
    start_date: str  # ISO date, e.g. "2026-09-01"
    end_date: str
    budget_hint: str | None = None  # free text, e.g. "moderate" or "$2000 total"
    travelers: int = 1


class DraftActivity(BaseModel):
    name: str
    category: str = "sightseeing"
    cost: Decimal = Decimal("0")
    day_number: int = 1

    @field_validator("cost", mode="before")
    @classmethod
    def _coerce_cost(cls, v):
        # Gemini is instructed to send plain numbers, but coerce leniently
        # anyway (e.g. "50", "50.00") rather than 500-ing the whole plan
        # over one malformed field -- see _coerce_plan in the router for
        # where a genuinely bad value gets defaulted instead of raising.
        try:
            return Decimal(str(v))
        except (InvalidOperation, TypeError):
            return Decimal("0")


class DraftStop(BaseModel):
    city: str
    country: str | None = None
    start_date: str
    end_date: str
    activities: list[DraftActivity] = []


class AiPlanDraft(BaseModel):
    """What comes back from POST /api/trips/ai-plan. Not persisted --
    the frontend holds this in local state and lets the user edit it
    before confirming."""
    trip_name: str
    description: str | None = None
    start_date: str
    end_date: str
    stops: list[DraftStop]
    warning: str | None = None  # set if the model's output needed coercion (see router)


class ConfirmPlanRequest(BaseModel):
    """The (possibly user-edited) draft, sent back to actually create the
    Trip/Stop/Activity rows. Same shape as AiPlanDraft minus `warning` --
    the frontend just strips that field before sending this back."""
    trip_name: str = Field(min_length=1, max_length=200)
    description: str | None = None
    start_date: str
    end_date: str
    stops: list[DraftStop]