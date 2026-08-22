"""
Runs on every startup. Idempotent: only inserts what's missing, never
overwrites or deletes anything a user has changed.

Add new permission codes to DEFAULT_PERMISSIONS as your app grows -- they'll
show up automatically next restart and can be attached to roles from the
System Settings -> Roles screen.
"""
from sqlalchemy.orm import Session

from app.models.permission import Permission
from app.models.role import Role
from app.models.setup_state import SetupState
from app.models.user import User

DEFAULT_PERMISSIONS = [
    ("users:read", "View admin users"),
    ("users:manage", "Create, edit, disable, and delete admin users"),
    ("roles:read", "View roles and permissions"),
    ("roles:manage", "Create, edit, and delete roles"),
    ("settings:view", "View system settings area"),
]


def seed_permissions(db: Session) -> list[Permission]:
    existing = {p.code: p for p in db.query(Permission).all()}
    created = []
    for code, description in DEFAULT_PERMISSIONS:
        if code not in existing:
            perm = Permission(code=code, description=description)
            db.add(perm)
            created.append(perm)
    if created:
        db.flush()
    db.commit()
    return db.query(Permission).all()


def seed_admin_role(db: Session, all_permissions: list[Permission]) -> Role:
    role = db.query(Role).filter(Role.name == "admin").first()
    if not role:
        role = Role(name="admin", description="Full access to everything", is_system=True)
        db.add(role)
        db.flush()

    # keep the system admin role in sync with every known permission
    role.permissions = all_permissions
    db.commit()
    return role


def seed_member_role(db: Session) -> Role:
    """
    Default role handed to anyone who signs up from the public /register
    screen. Deliberately zero permissions -- it just marks them as a normal
    signed-in user with no System Settings access. Give it permissions from
    the Roles screen if you want self-registered users to see more.
    """
    role = db.query(Role).filter(Role.name == "member").first()
    if not role:
        role = Role(name="member", description="Default role for self-registered users", is_system=True)
        db.add(role)
        db.commit()
    return role


def seed_setup_state(db: Session) -> None:
    state = db.query(SetupState).filter(SetupState.id == 1).first()
    if state:
        return

    # if a user already exists (e.g. DB carried over from before this table
    # existed), treat setup as already completed instead of relocking the app
    already_has_users = db.query(User).first() is not None
    state = SetupState(id=1, is_completed=already_has_users)
    db.add(state)
    db.commit()


def run_seed(db: Session) -> None:
    perms = seed_permissions(db)
    seed_admin_role(db, perms)
    seed_member_role(db)
    seed_setup_state(db)
