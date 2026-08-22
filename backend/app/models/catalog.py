"""
Read-mostly reference data: popular cities + example activities per city.
Separate from Trip/Stop/Activity -- this is the *catalog* users pick from,
not their actual trip data. Seeded once on startup (see seed.py), not
user-editable through the API.
"""
from sqlalchemy import Column, Integer, String, ForeignKey, Numeric
from sqlalchemy.orm import relationship

from app.core.database import Base


class City(Base):
    __tablename__ = "catalog_cities"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, index=True)
    country = Column(String(100), nullable=False, index=True)
    region = Column(String(100), nullable=True)  # e.g. "Southeast Asia", "Western Europe"
    cost_index = Column(String(20), nullable=True)  # "budget" / "moderate" / "expensive"
    popularity = Column(Integer, nullable=False, default=0)  # higher = shown first
    image_url = Column(String(500), nullable=True)

    activities = relationship(
        "CatalogActivity", back_populates="city", cascade="all, delete-orphan", order_by="CatalogActivity.name"
    )


class CatalogActivity(Base):
    __tablename__ = "catalog_activities"

    id = Column(Integer, primary_key=True, autoincrement=True)
    city_id = Column(Integer, ForeignKey("catalog_cities.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False)  # matches ACTIVITY_CATEGORIES on the frontend
    typical_cost = Column(Numeric(10, 2), nullable=False, default=0)
    description = Column(String(500), nullable=True)

    city = relationship("City", back_populates="activities")