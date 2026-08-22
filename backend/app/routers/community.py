"""
Community tab (Screen 10).

Read side is shared reference-ish data (every user's posts, visible to
every other user) -- same convention as catalog.py: login required, no
per-row ownership check on GET. Search / Filter / Sort are all backend
query params so the frontend never has to page through the whole table
client-side. "Group by" (the wireframe's third control) is left to the
frontend: it re-buckets whatever page of already-filtered/sorted posts it
got back, since grouping doesn't change *which* rows come back, only how
they're visually clustered on screen.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.trip import Trip
from app.models.community import CommunityPost, CommunityLike
from app.schemas.community import (
    CommunityPostCreate,
    CommunityPostUpdate,
    CommunityPostOut,
    LikeToggleOut,
    PostAuthor,
)

router = APIRouter(prefix="/api/community", tags=["Community"])


def _to_out(post: CommunityPost, current_user_id: int, liked_ids: set[int] | None = None) -> CommunityPostOut:
    liked = (post.id in liked_ids) if liked_ids is not None else any(
        like.user_id == current_user_id for like in post.likes
    )
    return CommunityPostOut(
        id=post.id,
        title=post.title,
        body=post.body,
        city=post.city,
        country=post.country,
        category=post.category,
        cover_photo=post.cover_photo,
        trip_id=post.trip_id,
        likes_count=post.likes_count,
        liked_by_me=liked,
        created_at=post.created_at,
        author=PostAuthor.model_validate(post.user),
    )


@router.get("", response_model=list[CommunityPostOut])
def list_posts(
    search: str | None = Query(None, description="Matches title, body, or city"),
    category: str | None = None,
    city: str | None = None,
    sort_by: str = Query("newest", pattern="^(newest|oldest|popular)$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    q = db.query(CommunityPost).options(joinedload(CommunityPost.user))

    if search:
        like = f"%{search}%"
        q = q.filter(
            or_(
                CommunityPost.title.ilike(like),
                CommunityPost.body.ilike(like),
                CommunityPost.city.ilike(like),
            )
        )
    if category:
        q = q.filter(CommunityPost.category == category)
    if city:
        q = q.filter(CommunityPost.city == city)

    if sort_by == "oldest":
        q = q.order_by(CommunityPost.created_at.asc())
    elif sort_by == "popular":
        q = q.order_by(CommunityPost.likes_count.desc(), CommunityPost.created_at.desc())
    else:
        q = q.order_by(CommunityPost.created_at.desc())

    posts = q.limit(200).all()

    liked_ids = {
        row.post_id
        for row in db.query(CommunityLike.post_id).filter(CommunityLike.user_id == user.id).all()
    }
    return [_to_out(p, user.id, liked_ids) for p in posts]


@router.get("/{post_id}", response_model=CommunityPostOut)
def get_post(post_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    post = (
        db.query(CommunityPost)
        .options(joinedload(CommunityPost.user))
        .filter(CommunityPost.id == post_id)
        .first()
    )
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return _to_out(post, user.id)


@router.post("", response_model=CommunityPostOut, status_code=status.HTTP_201_CREATED)
def create_post(data: CommunityPostCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if data.trip_id is not None:
        owned = db.query(Trip).filter(Trip.id == data.trip_id, Trip.user_id == user.id).first()
        if not owned:
            raise HTTPException(status_code=400, detail="trip_id must reference one of your own trips")

    post = CommunityPost(user_id=user.id, **data.model_dump())
    db.add(post)
    db.commit()
    db.refresh(post)
    return _to_out(post, user.id)


@router.patch("/{post_id}", response_model=CommunityPostOut)
def update_post(
    post_id: int,
    data: CommunityPostUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own posts")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(post, field, value)
    db.commit()
    db.refresh(post)
    return _to_out(post, user.id)


@router.delete("/{post_id}")
def delete_post(post_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own posts")

    db.delete(post)
    db.commit()
    return {"success": True}


@router.post("/{post_id}/like", response_model=LikeToggleOut)
def toggle_like(post_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    existing = (
        db.query(CommunityLike)
        .filter(CommunityLike.post_id == post_id, CommunityLike.user_id == user.id)
        .first()
    )
    if existing:
        db.delete(existing)
        post.likes_count = max(0, post.likes_count - 1)
        liked = False
    else:
        db.add(CommunityLike(post_id=post_id, user_id=user.id))
        post.likes_count += 1
        liked = True

    db.commit()
    return LikeToggleOut(liked=liked, likes_count=post.likes_count)