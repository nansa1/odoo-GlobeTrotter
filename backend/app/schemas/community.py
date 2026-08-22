from datetime import datetime

from pydantic import BaseModel, Field


class PostAuthor(BaseModel):
    """Just enough of User to render the avatar circle + name in a post row."""
    id: int
    username: str
    first_name: str | None = None
    last_name: str | None = None
    photo_url: str | None = None

    class Config:
        from_attributes = True


class CommunityPostBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(min_length=1, max_length=5000)
    city: str | None = None
    country: str | None = None
    category: str = "story"
    cover_photo: str | None = None
    trip_id: int | None = None


class CommunityPostCreate(CommunityPostBase):
    pass


class CommunityPostUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
    city: str | None = None
    country: str | None = None
    category: str | None = None
    cover_photo: str | None = None


class CommunityPostOut(BaseModel):
    id: int
    title: str
    body: str
    city: str | None = None
    country: str | None = None
    category: str
    cover_photo: str | None = None
    trip_id: int | None = None
    likes_count: int
    liked_by_me: bool = False
    created_at: datetime
    author: PostAuthor

    class Config:
        from_attributes = True


class LikeToggleOut(BaseModel):
    liked: bool
    likes_count: int