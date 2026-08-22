"""
Trips, Stops, Activities -- the core "plan a trip" flow.

Ownership model: every trip belongs to exactly one user (user_id). All
reads/writes here are scoped to `db.query(Trip).filter(Trip.user_id ==
user.id)` -- there's no separate permission system for this yet (unlike
Users/Roles), everyone can manage their own trips. Add a `trips:manage-any`
permission check later if admins need to see other users' trips.
"""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.trip import Trip, Stop, Activity
from app.schemas.trip import (
    TripCreate, TripUpdate, TripOut, TripSummary,
    StopCreate, StopUpdate, StopOut, StopReorderRequest,
    ActivityCreate, ActivityUpdate, ActivityOut,
    BudgetSummary, BudgetByCategory, BudgetByStop,
)

router = APIRouter(prefix="/api", tags=["Trips"])


# --- helpers -----------------------------------------------------------

def _get_owned_trip(db: Session, trip_id: int, user: User, with_children: bool = False) -> Trip:
    q = db.query(Trip)
    if with_children:
        q = q.options(joinedload(Trip.stops).joinedload(Stop.activities))
    trip = q.filter(Trip.id == trip_id, Trip.user_id == user.id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip


def _get_owned_stop(db: Session, stop_id: int, user: User) -> Stop:
    stop = (
        db.query(Stop)
        .join(Trip)
        .filter(Stop.id == stop_id, Trip.user_id == user.id)
        .first()
    )
    if not stop:
        raise HTTPException(status_code=404, detail="Stop not found")
    return stop


def _get_owned_activity(db: Session, activity_id: int, user: User) -> Activity:
    activity = (
        db.query(Activity)
        .join(Stop)
        .join(Trip)
        .filter(Activity.id == activity_id, Trip.user_id == user.id)
        .first()
    )
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    return activity


# --- trips ---------------------------------------------------------------

@router.get("/trips", response_model=list[TripSummary])
def list_trips(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trips = (
        db.query(Trip)
        .filter(Trip.user_id == user.id)
        .order_by(Trip.start_date.desc())
        .all()
    )
    return [
        TripSummary(
            id=t.id, name=t.name, description=t.description,
            start_date=t.start_date, end_date=t.end_date, cover_photo=t.cover_photo,
            status=t.status, stop_count=len(t.stops),
        )
        for t in trips
    ]


@router.post("/trips", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def create_trip(data: TripCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="End date can't be before start date")
    trip = Trip(user_id=user.id, **data.model_dump())
    db.add(trip)
    db.commit()
    db.refresh(trip)
    return trip


@router.get("/trips/{trip_id}", response_model=TripOut)
def get_trip(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _get_owned_trip(db, trip_id, user, with_children=True)


@router.patch("/trips/{trip_id}", response_model=TripOut)
def update_trip(trip_id: int, data: TripUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = _get_owned_trip(db, trip_id, user)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(trip, field, value)
    if trip.end_date < trip.start_date:
        raise HTTPException(status_code=400, detail="End date can't be before start date")
    db.commit()
    db.refresh(trip)
    return trip


@router.delete("/trips/{trip_id}")
def delete_trip(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = _get_owned_trip(db, trip_id, user)
    db.delete(trip)
    db.commit()
    return {"success": True}


# --- stops -----------------------------------------------------------------

@router.post("/trips/{trip_id}/stops", response_model=StopOut, status_code=status.HTTP_201_CREATED)
def add_stop(trip_id: int, data: StopCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = _get_owned_trip(db, trip_id, user)
    if data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="End date can't be before start date")
    stop = Stop(trip_id=trip.id, **data.model_dump())
    db.add(stop)
    db.commit()
    db.refresh(stop)
    return stop


@router.patch("/trips/{trip_id}/stops/reorder", response_model=list[StopOut])
def reorder_stops(
    trip_id: int,
    data: StopReorderRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Drag-and-drop reorder in the Itinerary Builder: the frontend sends
    every stop_id for this trip in its new order; order_index is rewritten
    to match (0, 1, 2, ...)."""
    trip = _get_owned_trip(db, trip_id, user, with_children=True)
    owned_ids = {s.id for s in trip.stops}

    if set(data.stop_ids) != owned_ids:
        raise HTTPException(status_code=400, detail="stop_ids must contain exactly this trip's stops")

    by_id = {s.id: s for s in trip.stops}
    for index, stop_id in enumerate(data.stop_ids):
        by_id[stop_id].order_index = index
    db.commit()

    return sorted(trip.stops, key=lambda s: s.order_index)


@router.patch("/stops/{stop_id}", response_model=StopOut)
def update_stop(stop_id: int, data: StopUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stop = _get_owned_stop(db, stop_id, user)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(stop, field, value)
    db.commit()
    db.refresh(stop)
    return stop


@router.delete("/stops/{stop_id}")
def delete_stop(stop_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stop = _get_owned_stop(db, stop_id, user)
    db.delete(stop)
    db.commit()
    return {"success": True}


# --- activities --------------------------------------------------------

@router.post("/stops/{stop_id}/activities", response_model=ActivityOut, status_code=status.HTTP_201_CREATED)
def add_activity(stop_id: int, data: ActivityCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stop = _get_owned_stop(db, stop_id, user)
    activity = Activity(stop_id=stop.id, **data.model_dump())
    db.add(activity)
    db.commit()
    db.refresh(activity)
    return activity


@router.patch("/activities/{activity_id}", response_model=ActivityOut)
def update_activity(activity_id: int, data: ActivityUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    activity = _get_owned_activity(db, activity_id, user)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(activity, field, value)
    db.commit()
    db.refresh(activity)
    return activity


@router.delete("/activities/{activity_id}")
def delete_activity(activity_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    activity = _get_owned_activity(db, activity_id, user)
    db.delete(activity)
    db.commit()
    return {"success": True}


# --- budget summary ------------------------------------------------------

@router.get("/trips/{trip_id}/budget-summary", response_model=BudgetSummary)
def budget_summary(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = _get_owned_trip(db, trip_id, user, with_children=True)

    by_category: dict[str, float] = {}
    by_stop: list[BudgetByStop] = []
    total = 0.0

    for stop in trip.stops:
        stop_total = 0.0
        for activity in stop.activities:
            cost = float(activity.cost)
            total += cost
            stop_total += cost
            key = activity.category or "Other"
            by_category[key] = by_category.get(key, 0.0) + cost
        by_stop.append(BudgetByStop(stop_id=stop.id, city=stop.city, total=stop_total))

    num_days = max((trip.end_date - trip.start_date).days + 1, 1)

    return BudgetSummary(
        trip_id=trip.id,
        total_cost=total,
        num_days=num_days,
        avg_cost_per_day=total / num_days,
        by_category=[BudgetByCategory(category=k, total=v) for k, v in sorted(by_category.items())],
        by_stop=by_stop,
    )