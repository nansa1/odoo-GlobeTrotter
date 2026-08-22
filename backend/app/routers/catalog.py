"""
Read-only browse/search endpoints over the seeded City/CatalogActivity
tables. No ownership checks needed -- this is shared reference data, same
for every user. Auth is still required (get_current_user) just to keep it
consistent with the rest of the app, not because the data itself is private.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.catalog import City, CatalogActivity
from app.schemas.catalog import CityOut, CityWithActivitiesOut, CatalogActivityOut

router = APIRouter(prefix="/api/catalog", tags=["Catalog"])


@router.get("/cities", response_model=list[CityOut])
def search_cities(
    search: str | None = Query(None, description="Matches city name or country"),
    region: str | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(City)
    if search:
        like = f"%{search}%"
        q = q.filter(or_(City.name.ilike(like), City.country.ilike(like)))
    if region:
        q = q.filter(City.region == region)
    return q.order_by(City.popularity.desc(), City.name).limit(50).all()


@router.get("/cities/{city_id}", response_model=CityWithActivitiesOut)
def get_city(city_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    city = (
        db.query(City)
        .options(joinedload(City.activities))
        .filter(City.id == city_id)
        .first()
    )
    if not city:
        raise HTTPException(status_code=404, detail="City not found")
    return city


@router.get("/cities/{city_id}/activities", response_model=list[CatalogActivityOut])
def city_activities(
    city_id: int,
    category: str | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if not db.query(City).filter(City.id == city_id).first():
        raise HTTPException(status_code=404, detail="City not found")
    q = db.query(CatalogActivity).filter(CatalogActivity.city_id == city_id)
    if category:
        q = q.filter(CatalogActivity.category == category)
    return q.order_by(CatalogActivity.name).all()