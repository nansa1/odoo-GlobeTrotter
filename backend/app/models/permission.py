from sqlalchemy import Column, Integer, String

from app.core.database import Base


class Permission(Base):
    """
    A single fine-grained capability, e.g. "users:manage".
    Convention: "<resource>:<action>". Not enforced -- just keeps things readable.
    """
    __tablename__ = "permissions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=True)
