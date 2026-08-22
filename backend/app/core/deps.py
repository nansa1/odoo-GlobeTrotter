"""
Auth/RBAC dependencies used by routers.

Design choice: permissions are re-read from the database on every request
(get_current_user loads the user + roles + permissions fresh), not trusted
from stale JWT claims. The JWT only proves *who* you are; the DB is the
source of truth for *what you can do*. That means revoking a role takes
effect on the user's very next request, no re-login required.
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if creds is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    payload = decode_access_token(creds.credentials)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User no longer exists")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    return user


def require_permission(*any_of: str):
    """
    Usage: Depends(require_permission("users:manage"))
    Passes if the current user has ANY of the listed permission codes.
    """
    def checker(user: User = Depends(get_current_user)) -> User:
        user_perms = user.permission_codes
        if not any(code in user_perms for code in any_of):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return user
    return checker


def require_role(*any_of: str):
    """Usage: Depends(require_role("admin"))"""
    def checker(user: User = Depends(get_current_user)) -> User:
        names = set(user.role_names)
        if not any(r in names for r in any_of):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role")
        return user
    return checker
