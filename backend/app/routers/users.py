"""
System Settings -> Users. Local-admin-account management: create, edit,
disable, delete, assign roles, force a password reset.

Everything here is gated on the "users:*" permissions rather than a
hardcoded role name, so it keeps working even if you rename/restructure
roles later.
"""
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_permission, get_current_user
from app.core.security import hash_password
from app.models.role import Role
from app.models.user import User
from app.schemas.user import UserOut, UserCreate, UserUpdate, AdminResetPasswordRequest, MeUpdate

router = APIRouter(prefix="/api/users", tags=["Users"])

# Uploaded avatars land here; app/main.py mounts this directory at /media.
MEDIA_DIR = Path(__file__).resolve().parent.parent / "media" / "avatars"
MEDIA_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_PHOTO_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif"}
MAX_PHOTO_BYTES = 5 * 1024 * 1024  # 5 MB


def _to_out(user: User) -> UserOut:
    out = UserOut.model_validate(user)
    out.permissions = sorted(user.permission_codes)
    return out


def _resolve_roles(db: Session, role_ids: list[int]) -> list[Role]:
    if not role_ids:
        return []
    roles = db.query(Role).filter(Role.id.in_(role_ids)).all()
    if len(roles) != len(set(role_ids)):
        raise HTTPException(status_code=400, detail="One or more role IDs don't exist")
    return roles


@router.post("/me/photo", response_model=UserOut)
def upload_my_photo(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_PHOTO_TYPES:
        raise HTTPException(status_code=400, detail="Photo must be JPEG, PNG, WEBP, or GIF")

    contents = file.file.read()
    if len(contents) > MAX_PHOTO_BYTES:
        raise HTTPException(status_code=400, detail="Photo must be under 5MB")

    # remove any previous avatar file for this user before saving the new one
    for old in MEDIA_DIR.glob(f"user-{user.id}-*"):
        old.unlink(missing_ok=True)

    ext = ALLOWED_PHOTO_TYPES[file.content_type]
    filename = f"user-{user.id}-{uuid.uuid4().hex[:8]}{ext}"
    (MEDIA_DIR / filename).write_bytes(contents)

    user.photo_url = f"/media/avatars/{filename}"
    db.commit()
    db.refresh(user)
    return _to_out(user)


@router.patch("/me", response_model=UserOut)
def update_my_profile(data: MeUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return _to_out(user)


@router.get("", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), _=Depends(require_permission("users:read", "users:manage"))):
    return [_to_out(u) for u in db.query(User).order_by(User.username).all()]


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(data: UserCreate, db: Session = Depends(get_db), _=Depends(require_permission("users:manage"))):
    if db.query(User).filter(User.username == data.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already taken")

    user = User(
        username=data.username,
        email=data.email,
        password_hash=hash_password(data.password),
        is_active=True,
        must_reset_password=True,  # admin-set temp password -> force a change on first login
    )
    user.roles = _resolve_roles(db, data.role_ids)
    db.add(user)
    db.commit()
    db.refresh(user)
    return _to_out(user)


@router.patch("/{user_id}", response_model=UserOut)
def update_user(user_id: int, data: UserUpdate, db: Session = Depends(get_db), _=Depends(require_permission("users:manage"))):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if data.email is not None:
        if db.query(User).filter(User.email == data.email, User.id != user_id).first():
            raise HTTPException(status_code=400, detail="Email already taken")
        user.email = data.email
    if data.is_active is not None:
        user.is_active = data.is_active
    if data.role_ids is not None:
        user.roles = _resolve_roles(db, data.role_ids)

    db.commit()
    db.refresh(user)
    return _to_out(user)


@router.post("/{user_id}/reset-password")
def admin_reset_password(user_id: int, data: AdminResetPasswordRequest, db: Session = Depends(get_db), _=Depends(require_permission("users:manage"))):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.password_hash = hash_password(data.new_password)
    user.must_reset_password = True
    db.commit()
    return {"success": True}


@router.delete("/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), current: User = Depends(require_permission("users:manage"))):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current.id:
        raise HTTPException(status_code=400, detail="You can't delete your own account")

    is_last_admin = (
        any(r.is_system for r in user.roles)
        and db.query(User).join(User.roles).filter(Role.is_system == True).count() <= 1  # noqa: E712
    )
    if is_last_admin:
        raise HTTPException(status_code=400, detail="Can't delete the last remaining admin")

    db.delete(user)
    db.commit()
    return {"success": True}