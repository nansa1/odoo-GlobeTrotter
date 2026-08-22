"""
Community tab (Screen 10) -- users share trip experiences/tips, other users
can search/filter/sort and like them.

Independent of the private Trip data: a post can optionally reference the
Trip it came from (trip_id), but only the poster's own title/body/city text
is ever shown publicly -- the linked trip itself is never exposed to anyone
but its owner (see routers/community.py's ownership check on create).

One-directional relationships only (CommunityPost.user / .trip) -- User and
Trip aren't touched, so this file is purely additive to the rest of the app.
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.orm import relationship

from app.core.database import Base

# Loose convention for the Filter dropdown -- not enforced at the DB level
# so you can add a new category later without a migration.
CATEGORIES = ["story", "tip", "review", "photo"]


class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="SET NULL"), nullable=True, index=True)

    title = Column(String(200), nullable=False)
    body = Column(Text, nullable=False)
    city = Column(String(100), nullable=True, index=True)
    country = Column(String(100), nullable=True)
    category = Column(String(30), nullable=False, default="story", index=True)
    cover_photo = Column(String(500), nullable=True)

    likes_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    user = relationship("User")
    trip = relationship("Trip")
    likes = relationship("CommunityLike", back_populates="post", cascade="all, delete-orphan")


class CommunityLike(Base):
    """One row per (user, post) like -- existence *is* the "liked" state, so
    toggling is just insert/delete. likes_count on the post stays as a fast
    denormalized counter so "Sort by: Most popular" doesn't need a COUNT/JOIN
    on every list request."""
    __tablename__ = "community_likes"
    __table_args__ = (UniqueConstraint("post_id", "user_id", name="uq_community_like_post_user"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    post_id = Column(Integer, ForeignKey("community_posts.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    post = relationship("CommunityPost", back_populates="likes")