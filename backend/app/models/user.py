from sqlalchemy import Column, Integer, String, Boolean, DateTime, func
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.associations import user_roles


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)

    # Profile fields collected on the public registration screen. All
    # optional at the DB level so admin-created users (who skip this form)
    # don't need them filled in.
    first_name = Column(String(100), nullable=True)
    last_name = Column(String(100), nullable=True)
    phone = Column(String(30), nullable=True)
    city = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    additional_info = Column(String(1000), nullable=True)
    photo_url = Column(String(500), nullable=True)

    is_active = Column(Boolean, default=True, nullable=False)

    # True right after an admin creates this account with a temp password,
    # or right after an admin force-resets it. Frontend redirects to
    # /reset-password until this clears.
    must_reset_password = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    roles = relationship(
        "Role", secondary=user_roles, backref="users", lazy="joined"
    )

    @property
    def permission_codes(self) -> set[str]:
        codes: set[str] = set()
        for role in self.roles:
            for perm in role.permissions:
                codes.add(perm.code)
        return codes

    @property
    def role_names(self) -> list[str]:
        return [r.name for r in self.roles]

    @property
    def full_name(self) -> str | None:
        parts = [p for p in (self.first_name, self.last_name) if p]
        return " ".join(parts) if parts else None
