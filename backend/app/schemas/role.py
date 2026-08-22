from pydantic import BaseModel, Field

from app.schemas.permission import PermissionOut


class RoleOut(BaseModel):
    id: int
    name: str
    description: str | None = None
    is_system: bool
    permissions: list[PermissionOut] = []

    class Config:
        from_attributes = True


class RoleCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = None
    permission_codes: list[str] = []


class RoleUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    permission_codes: list[str] | None = None
