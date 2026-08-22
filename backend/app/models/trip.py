"""
Trip / Stop / Activity -- the core travel-planning data.

Kept to 3 tables per the build plan: Trip (a journey), Stop (a city within
it, ordered), Activity (a thing to do within a stop, tied to a day number).
Status isn't a stored column -- it's derived from today's date vs the trip's
date range, so there's nothing to keep in sync as time passes.
"""
from datetime import date
from decimal import Decimal

from sqlalchemy import Column, Integer, String, Date, Text, Numeric, ForeignKey, Boolean, DateTime, func
from sqlalchemy.orm import relationship

from app.core.database import Base


class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    cover_photo = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Public sharing: a trip becomes viewable (read-only, no auth) at
    # /share/{share_token} once is_public is flipped on. The token is
    # generated once and kept stable across share/unshare toggles so a
    # previously-shared link starts working again if re-enabled.
    is_public = Column(Boolean, nullable=False, default=False, server_default="0")
    share_token = Column(String(32), nullable=True, unique=True, index=True)

    stops = relationship(
        "Stop", back_populates="trip", cascade="all, delete-orphan", order_by="Stop.order_index"
    )

    @property
    def status(self) -> str:
        today = date.today()
        if today < self.start_date:
            return "upcoming"
        if today > self.end_date:
            return "completed"
        return "ongoing"


class Stop(Base):
    __tablename__ = "stops"

    id = Column(Integer, primary_key=True, autoincrement=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    city = Column(String(100), nullable=False)
    country = Column(String(100), nullable=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    order_index = Column(Integer, nullable=False, default=0)

    trip = relationship("Trip", back_populates="stops")
    activities = relationship(
        "Activity", back_populates="stop", cascade="all, delete-orphan", order_by="Activity.day_number"
    )


class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, autoincrement=True)
    stop_id = Column(Integer, ForeignKey("stops.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(50), nullable=True)  # sightseeing / food / adventure / transport / stay ...
    cost = Column(Numeric(10, 2), nullable=False, default=Decimal("0"))
    day_number = Column(Integer, nullable=False, default=1)
    notes = Column(String(500), nullable=True)

    stop = relationship("Stop", back_populates="activities")