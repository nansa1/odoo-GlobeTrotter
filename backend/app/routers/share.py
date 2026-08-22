"""
Public/Shared Itinerary View (Screen 11 in the wireframes).

Two halves:
  - Owner-only endpoints (auth required) to turn sharing on/off for a trip.
  - Public endpoints (NO auth) that resolve a share token to a read-only
    trip, plus a "copy trip" endpoint that clones it into the *viewer's*
    account (viewer must be logged in for that one step only).

The share token is opaque and unguessable (secrets.token_urlsafe), so
knowing it is the only "auth" a viewer needs for the read-only view --
same trust model as a Google Docs "anyone with the link" share.
"""
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.trip import Trip, Stop, Activity
from app.routers.trips import _get_owned_trip
from app.schemas.trip import ShareStatus, PublicTripOut, TripOut

router = APIRouter(prefix="/api", tags=["Sharing"])


def _trip_with_children(db: Session, **filters) -> Trip | None:
    return (
        db.query(Trip)
        .options(joinedload(Trip.stops).joinedload(Stop.activities))
        .filter_by(**filters)
        .first()
    )


# --- owner controls --------------------------------------------------------

@router.post("/trips/{trip_id}/share", response_model=ShareStatus)
def enable_share(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = _get_owned_trip(db, trip_id, user)
    if not trip.share_token:
        # 22 url-safe chars, effectively unguessable; re-rolled only if a
        # freak collision somehow occurs (practically never at this scale).
        token = secrets.token_urlsafe(16)
        while db.query(Trip).filter(Trip.share_token == token).first():
            token = secrets.token_urlsafe(16)
        trip.share_token = token
    trip.is_public = True
    db.commit()
    return ShareStatus(is_public=True, share_token=trip.share_token, share_path=f"/share/{trip.share_token}")


@router.delete("/trips/{trip_id}/share", response_model=ShareStatus)
def disable_share(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Turns the public link off. The token is kept (not cleared) so
    re-enabling later restores the same URL instead of minting a new one."""
    trip = _get_owned_trip(db, trip_id, user)
    trip.is_public = False
    db.commit()
    return ShareStatus(is_public=False, share_token=trip.share_token, share_path=None)


@router.get("/trips/{trip_id}/share", response_model=ShareStatus)
def get_share_status(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = _get_owned_trip(db, trip_id, user)
    return ShareStatus(
        is_public=trip.is_public,
        share_token=trip.share_token,
        share_path=f"/share/{trip.share_token}" if trip.is_public and trip.share_token else None,
    )


# --- public (no auth) -------------------------------------------------------

@router.get("/public/trips/{token}", response_model=PublicTripOut)
def get_public_trip(token: str, db: Session = Depends(get_db)):
    trip = _trip_with_children(db, share_token=token, is_public=True)
    if not trip:
        raise HTTPException(status_code=404, detail="This trip isn't shared, or the link is no longer valid")
    return trip


@router.post("/public/trips/{token}/copy", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def copy_public_trip(token: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Clones a shared trip's stops + activities into the current (logged-in)
    user's account as a brand new, independent trip -- the viewer's copy is
    never linked back to the original, so editing it can't affect the source."""
    source = _trip_with_children(db, share_token=token, is_public=True)
    if not source:
        raise HTTPException(status_code=404, detail="This trip isn't shared, or the link is no longer valid")

    new_trip = Trip(
        user_id=user.id,
        name=f"{source.name} (Copy)",
        description=source.description,
        start_date=source.start_date,
        end_date=source.end_date,
        cover_photo=source.cover_photo,
    )
    for stop in source.stops:
        new_stop = Stop(
            city=stop.city,
            country=stop.country,
            start_date=stop.start_date,
            end_date=stop.end_date,
            order_index=stop.order_index,
        )
        for activity in stop.activities:
            new_stop.activities.append(Activity(
                name=activity.name,
                category=activity.category,
                cost=activity.cost,
                day_number=activity.day_number,
                notes=activity.notes,
            ))
        new_trip.stops.append(new_stop)

    db.add(new_trip)
    db.commit()
    db.refresh(new_trip)
    return new_trip