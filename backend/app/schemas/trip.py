from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class ActivityBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    category: str | None = None
    cost: Decimal = Decimal("0")
    day_number: int = 1
    notes: str | None = None


class ActivityCreate(ActivityBase):
    pass


class ActivityUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    cost: Decimal | None = None
    day_number: int | None = None
    notes: str | None = None


class ActivityOut(ActivityBase):
    id: int
    stop_id: int

    class Config:
        from_attributes = True


class StopBase(BaseModel):
    city: str = Field(min_length=1, max_length=100)
    country: str | None = None
    start_date: date
    end_date: date
    order_index: int = 0


class StopCreate(StopBase):
    pass


class StopUpdate(BaseModel):
    city: str | None = None
    country: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    order_index: int | None = None


class StopReorderRequest(BaseModel):
    """New stop order for a trip, expressed as the full list of stop IDs in
    their desired order (index in the list == new order_index)."""
    stop_ids: list[int]


class StopOut(StopBase):
    id: int
    trip_id: int
    activities: list[ActivityOut] = []

    class Config:
        from_attributes = True


class TripBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str | None = None
    start_date: date
    end_date: date
    cover_photo: str | None = None


class TripCreate(TripBase):
    pass


class TripUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    cover_photo: str | None = None


class TripOut(TripBase):
    id: int
    user_id: int
    status: str
    is_public: bool = False
    share_token: str | None = None
    stops: list[StopOut] = []

    class Config:
        from_attributes = True


class PublicTripOut(BaseModel):
    """What a non-owner sees at /share/{token} -- same shape as TripOut minus
    ownership/sharing internals (user_id, is_public, share_token itself)."""
    id: int
    name: str
    description: str | None = None
    start_date: date
    end_date: date
    cover_photo: str | None = None
    status: str
    stops: list[StopOut] = []

    class Config:
        from_attributes = True


class ShareStatus(BaseModel):
    is_public: bool
    share_token: str | None
    share_path: str | None = None  # frontend route, e.g. "/share/abc123"


class TripSummary(BaseModel):
    """Lighter payload for list views (Dashboard, My Trips) -- no nested stops/activities."""
    id: int
    name: str
    description: str | None = None
    start_date: date
    end_date: date
    cover_photo: str | None = None
    status: str
    stop_count: int

    class Config:
        from_attributes = True


class BudgetByCategory(BaseModel):
    category: str
    total: Decimal


class BudgetByStop(BaseModel):
    stop_id: int
    city: str
    total: Decimal


class BudgetSummary(BaseModel):
    trip_id: int
    total_cost: Decimal
    num_days: int
    avg_cost_per_day: Decimal
    by_category: list[BudgetByCategory]
    by_stop: list[BudgetByStop]