"""
System Settings -> Roles.

This is the "add any role" piece: roles are rows in a table, not an enum
in code. Create one with whatever permission codes you want and it's
immediately usable everywhere require_permission()/require_role() are used.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_permission
from app.models.permission import Permission
from app.models.role import Role
from app.schemas.role import RoleOut, RoleCreate, RoleUpdate
from app.schemas.permission import PermissionOut

router = APIRouter(prefix="/api/roles", tags=["Roles"])


@router.get("", response_model=list[RoleOut])
def list_roles(db: Session = Depends(get_db), _=Depends(require_permission("roles:read", "roles:manage"))):
    return db.query(Role).order_by(Role.name).all()


@router.get("/permissions", response_model=list[PermissionOut])
def list_permissions(db: Session = Depends(get_db), _=Depends(require_permission("roles:read", "roles:manage"))):
    return db.query(Permission).order_by(Permission.code).all()


def _resolve_permissions(db: Session, codes: list[str]) -> list[Permission]:
    if not codes:
        return []
    perms = db.query(Permission).filter(Permission.code.in_(codes)).all()
    found_codes = {p.code for p in perms}
    missing = set(codes) - found_codes
    if missing:
        raise HTTPException(status_code=400, detail=f"Unknown permission codes: {', '.join(sorted(missing))}")
    return perms


@router.post("", response_model=RoleOut, status_code=status.HTTP_201_CREATED)
def create_role(data: RoleCreate, db: Session = Depends(get_db), _=Depends(require_permission("roles:manage"))):
    if db.query(Role).filter(Role.name == data.name).first():
        raise HTTPException(status_code=400, detail="A role with this name already exists")

    role = Role(name=data.name, description=data.description, is_system=False)
    role.permissions = _resolve_permissions(db, data.permission_codes)
    db.add(role)
    db.commit()
    db.refresh(role)
    return role


@router.patch("/{role_id}", response_model=RoleOut)
def update_role(role_id: int, data: RoleUpdate, db: Session = Depends(get_db), _=Depends(require_permission("roles:manage"))):
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    if role.is_system and (data.name is not None or data.permission_codes is not None):
        raise HTTPException(status_code=400, detail="The built-in admin role can't be renamed or have its permissions changed")

    if data.name is not None:
        role.name = data.name
    if data.description is not None:
        role.description = data.description
    if data.permission_codes is not None:
        role.permissions = _resolve_permissions(db, data.permission_codes)

    db.commit()
    db.refresh(role)
    return role


@router.delete("/{role_id}")
def delete_role(role_id: int, db: Session = Depends(get_db), _=Depends(require_permission("roles:manage"))):
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    if role.is_system:
        raise HTTPException(status_code=400, detail="The built-in admin role can't be deleted")
    if role.users:
        raise HTTPException(status_code=400, detail="Can't delete a role that's still assigned to users")

    db.delete(role)
    db.commit()
    return {"success": True}
