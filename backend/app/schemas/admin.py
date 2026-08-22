from pydantic import BaseModel


class AdminOverview(BaseModel):
    total_users: int
    total_trips: int
    total_community_posts: int
    trips_upcoming: int
    trips_ongoing: int
    trips_completed: int
    new_users_last_30_days: int


class PopularCity(BaseModel):
    city: str
    country: str | None = None
    trip_count: int


class PopularActivityCategory(BaseModel):
    category: str
    count: int
    total_cost: float


class MonthlyCount(BaseModel):
    month: str  # "2026-03"
    count: int


class AdminTrends(BaseModel):
    new_users_by_month: list[MonthlyCount]
    new_trips_by_month: list[MonthlyCount]