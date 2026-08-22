from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.schemas.role import RoleOut


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    first_name: str | None = None
    last_name: str | None = None
    phone: str | None = None
    city: str | None = None
    country: str | None = None
    additional_info: str | None = None
    photo_url: str | None = None
    is_active: bool
    must_reset_password: bool
    created_at: datetime | None = None
    roles: list[RoleOut] = []
    permissions: list[str] = []

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)
    role_ids: list[int] = []


class UserUpdate(BaseModel):
    email: EmailStr | None = None
    is_active: bool | None = None
    role_ids: list[int] | None = None


class MeUpdate(BaseModel):
    """Self-service profile edit -- Screen 12 (Profile/Settings). Deliberately
    excludes username/email/roles/is_active: those are identity/admin-owned
    fields, not something a user edits about themselves here."""
    first_name: str | None = Field(default=None, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    phone: str | None = Field(default=None, max_length=30)
    city: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    additional_info: str | None = Field(default=None, max_length=1000)


class AdminResetPasswordRequest(BaseModel):
    new_password: str = Field(min_length=8)