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


class AdminResetPasswordRequest(BaseModel):
    new_password: str = Field(min_length=8)
