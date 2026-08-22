from sqlalchemy import Column, Integer, Boolean, DateTime

from app.core.database import Base


class SetupState(Base):
    """
    Singleton row (id is always 1). Tracks whether the first-time setup
    wizard (create the initial admin account) has been completed.
    """
    __tablename__ = "setup_state"

    id = Column(Integer, primary_key=True)
    is_completed = Column(Boolean, default=False, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
