"""
First-time setup wizard.

Flow: app boots with zero users -> GET /status returns is_completed=false ->
frontend shows the "create your admin account" screen -> POST /initialize
creates that user with the system "admin" role, marks setup complete, and
logs them straight in (returns a token) so there's no extra step.

Every endpoint here except /status 404s (well, 409s) once setup is done, so
this can never be used to create a second admin behind the login screen.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.security import hash_password, create_access_token
from app.models.role import Role
from app.models.setup_state import SetupState
from app.models.user import User
from app.schemas.auth import SetupStatus, SetupInitRequest, TokenResponse
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/setup", tags=["Setup"])


def _get_state(db: Session) -> SetupState:
    state = db.query(SetupState).filter(SetupState.id == 1).first()
    if not state:
        state = SetupState(id=1, is_completed=False)
        db.add(state)
        db.commit()
        db.refresh(state)
    return state


@router.get("/status", response_model=SetupStatus)
def setup_status(db: Session = Depends(get_db)):
    state = _get_state(db)
    return SetupStatus(is_completed=state.is_completed)


@router.post("/initialize", response_model=TokenResponse)
def initialize(data: SetupInitRequest, db: Session = Depends(get_db)):
    state = _get_state(db)
    if state.is_completed:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Setup already completed")

    if db.query(User).filter(User.username == data.username).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username already taken")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already taken")

    admin_role = db.query(Role).filter(Role.name == "admin").first()
    if not admin_role:
        # extremely defensive -- seed.py should always create this on startup
        raise HTTPException(status_code=500, detail="Admin role missing; restart the server")

    user = User(
        username=data.username,
        email=data.email,
        password_hash=hash_password(data.password),
        must_reset_password=False,  # they just chose it themselves
        is_active=True,
    )
    user.roles = [admin_role]
    db.add(user)

    state.is_completed = True
    state.completed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id)
    user_out = UserOut.model_validate(user)
    user_out.permissions = sorted(user.permission_codes)
    return TokenResponse(access_token=token, user=user_out)
