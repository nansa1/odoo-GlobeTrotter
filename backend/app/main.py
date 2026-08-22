from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.core.database import Base, engine, SessionLocal
from app.routers import setup, auth, users, roles
from app import seed
from app.routers import setup, auth, users, roles, trips 
from app.routers import setup, auth, users, roles, trips, catalog
from app.routers import share
from app.routers import community
from app.routers import admin
from app.routers import ai_plan

settings = get_settings()


def _migrate_trip_share_columns(engine):
    """Base.metadata.create_all only creates *missing* tables -- it won't
    add new columns to a trips table that already exists from before the
    sharing feature. This adds them in place (SQLite only) so existing
    app.db files from earlier in the hackathon don't need to be deleted."""
    if not settings.DATABASE_URL.startswith("sqlite"):
        return
    with engine.connect() as conn:
        existing_cols = {row[1] for row in conn.exec_driver_sql("PRAGMA table_info(trips)")}
        if "is_public" not in existing_cols:
            conn.exec_driver_sql("ALTER TABLE trips ADD COLUMN is_public BOOLEAN NOT NULL DEFAULT 0")
        if "share_token" not in existing_cols:
            conn.exec_driver_sql("ALTER TABLE trips ADD COLUMN share_token VARCHAR(32)")
        if "created_at" not in existing_cols:
            conn.exec_driver_sql("ALTER TABLE trips ADD COLUMN created_at DATETIME")
            # backfill existing rows so admin trend charts have something to show
            conn.exec_driver_sql("UPDATE trips SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL")
        conn.commit()

# Built frontend (npm run build in ../frontend) lands in frontend/dist.
# Serving it from here means one process/port for the whole app -- no CORS,
# no second server to run in production.
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _migrate_trip_share_columns(engine)
    db = SessionLocal()
    try:
        seed.run_seed(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Auth/RBAC Boilerplate API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(setup.router)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(roles.router)
app.include_router(trips.router)
app.include_router(catalog.router)
app.include_router(share.router)
app.include_router(community.router)
app.include_router(admin.router)
app.include_router(ai_plan.router)


# Uploaded profile photos (see routers/users.py upload_my_photo)
MEDIA_DIR = Path(__file__).resolve().parent / "media"
MEDIA_DIR.mkdir(exist_ok=True)
app.mount("/media", StaticFiles(directory=str(MEDIA_DIR)), name="media")


@app.get("/api/health")
def health():
    return {"status": "ok"}


# --- Serve the built frontend (production) ---------------------------------
# Registered last so it never shadows an /api/* route above. Vite's hashed
# assets live under dist/assets; everything else (any client-side route,
# e.g. /system-settings/users on a hard refresh) falls through to
# index.html and React Router takes it from there.
if FRONTEND_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")