from sqlalchemy import Column, Integer, String, Boolean
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.associations import role_permissions


class Role(Base):
    """
    A named bundle of permissions. Roles are fully dynamic -- create as many
    as you want at runtime via POST /api/roles, no code changes needed.
    """
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=True)

    # system roles (currently just "admin") can't be deleted or renamed,
    # so there's always at least one role that can administer the app.
    is_system = Column(Boolean, default=False, nullable=False)

    permissions = relationship(
        "Permission", secondary=role_permissions, backref="roles", lazy="joined"
    )
