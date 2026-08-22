from decimal import Decimal
from pydantic import BaseModel


class CatalogActivityOut(BaseModel):
    id: int
    city_id: int
    name: str
    category: str
    typical_cost: Decimal
    description: str | None = None

    class Config:
        from_attributes = True


class CityOut(BaseModel):
    id: int
    name: str
    country: str
    region: str | None = None
    cost_index: str | None = None
    popularity: int
    image_url: str | None = None

    class Config:
        from_attributes = True


class CityWithActivitiesOut(CityOut):
    activities: list[CatalogActivityOut] = []