"""
Admin Panel (Screen 12) -- platform-wide stats for anyone with the
"admin:analytics" permission. Read-only: this router never mutates trip or
user data, it only aggregates what's already there. "Manage Users" itself
stays on the existing System Settings -> Users page (users:manage) rather
than being duplicated here -- this is purely the analytics/reporting layer.
"""
from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_permission
from app.models.user import User
from app.models.trip import Trip, Stop, Activity
from app.models.community import CommunityPost
from app.schemas.admin import AdminOverview, PopularCity, PopularActivityCategory, AdminTrends, MonthlyCount

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"],
    dependencies=[Depends(require_permission("admin:analytics"))],
)


@router.get("/overview", response_model=AdminOverview)
def get_overview(db: Session = Depends(get_db)):
    today = date.today()
    thirty_days_ago = today - timedelta(days=30)

    total_users = db.query(func.count(User.id)).scalar() or 0
    total_trips = db.query(func.count(Trip.id)).scalar() or 0
    total_posts = db.query(func.count(CommunityPost.id)).scalar() or 0
    new_users = (
        db.query(func.count(User.id)).filter(func.date(User.created_at) >= thirty_days_ago).scalar() or 0
    )

    # Trip.status is a Python property (derived from today vs date range),
    # not a DB column, so status counts are computed in Python rather than
    # with a SQL GROUP BY.
    counts = {"upcoming": 0, "ongoing": 0, "completed": 0}
    for (start, end) in db.query(Trip.start_date, Trip.end_date).all():
        if today < start:
            counts["upcoming"] += 1
        elif today > end:
            counts["completed"] += 1
        else:
            counts["ongoing"] += 1

    return AdminOverview(
        total_users=total_users,
        total_trips=total_trips,
        total_community_posts=total_posts,
        trips_upcoming=counts["upcoming"],
        trips_ongoing=counts["ongoing"],
        trips_completed=counts["completed"],
        new_users_last_30_days=new_users,
    )


@router.get("/popular-cities", response_model=list[PopularCity])
def get_popular_cities(db: Session = Depends(get_db), limit: int = 8):
    rows = (
        db.query(Stop.city, Stop.country, func.count(Stop.id).label("trip_count"))
        .group_by(Stop.city, Stop.country)
        .order_by(func.count(Stop.id).desc())
        .limit(limit)
        .all()
    )
    return [PopularCity(city=r.city, country=r.country, trip_count=r.trip_count) for r in rows]


@router.get("/popular-activities", response_model=list[PopularActivityCategory])
def get_popular_activities(db: Session = Depends(get_db), limit: int = 8):
    rows = (
        db.query(
            Activity.category,
            func.count(Activity.id).label("count"),
            func.coalesce(func.sum(Activity.cost), 0).label("total_cost"),
        )
        .group_by(Activity.category)
        .order_by(func.count(Activity.id).desc())
        .limit(limit)
        .all()
    )
    return [
        PopularActivityCategory(category=r.category or "Uncategorized", count=r.count, total_cost=float(r.total_cost))
        for r in rows
    ]


def _last_n_months(n: int) -> list[str]:
    """['2026-03', '2026-04', ..., current month] -- ensures months with
    zero activity still show up as 0 instead of being skipped in the chart."""
    today = date.today()
    months = []
    y, m = today.year, today.month
    for _ in range(n):
        months.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m = 12
            y -= 1
    return list(reversed(months))


@router.get("/trends", response_model=AdminTrends)
def get_trends(db: Session = Depends(get_db), months: int = 6):
    month_labels = _last_n_months(months)

    user_counts: dict[str, int] = defaultdict(int)
    for (created_at,) in db.query(User.created_at).all():
        if created_at:
            user_counts[f"{created_at.year:04d}-{created_at.month:02d}"] += 1

    trip_counts: dict[str, int] = defaultdict(int)
    for (created_at,) in db.query(Trip.created_at).all():
        if created_at:
            trip_counts[f"{created_at.year:04d}-{created_at.month:02d}"] += 1

    return AdminTrends(
        new_users_by_month=[MonthlyCount(month=m, count=user_counts.get(m, 0)) for m in month_labels],
        new_trips_by_month=[MonthlyCount(month=m, count=trip_counts.get(m, 0)) for m in month_labels],
    )