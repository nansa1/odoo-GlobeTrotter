# Boilerplate Backend (FastAPI + JWT + RBAC)

A minimal, reusable auth backend you can drop into any hackathon/side project.

## What's included
- JWT login (`/api/auth/login`) — no server-side session state
- First-time setup wizard (`/api/setup/*`) — app boots with **no** admin account;
  the first person to open it creates the initial admin
- Forced password reset flow (`must_reset_password` flag) for admin-created users
- Dynamic RBAC: `Role` <-> `Permission` <-> `User` are all many-to-many tables.
  You are **not** limited to hardcoded roles — create new roles with any
  combination of permissions from `/api/roles`, at runtime, from the UI.
- System Settings endpoints for managing users and roles (`/api/users`, `/api/roles`)

## Quick start
```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # edit SECRET_KEY before shipping anywhere real
uvicorn app.main:app --reload --port 8000
```

On first run the app creates `app.db` (SQLite), seeds a starter permission set,
and seeds a system `admin` role with every permission. No user exists yet —
open the frontend and you'll land on the first-time setup screen.

## Adding your own permissions
Edit `DEFAULT_PERMISSIONS` in `app/seed.py`. New permissions are inserted on
every startup (existing ones are left alone), so you can keep adding to that
list as your project grows and just restart the server.

## Adding a new role
No code change needed — call `POST /api/roles` (or use the System Settings ->
Roles screen) with a name and a list of permission codes. Roles created this
way work everywhere `require_permission(...)` is used.

## Folder map
```
app/
  core/       settings, db session, security (hashing + JWT), RBAC dependencies
  models/     SQLAlchemy models (User, Role, Permission, SetupState)
  schemas/    Pydantic request/response models
  routers/    setup, auth, users, roles
  seed.py     default permissions/role seeding, runs on startup
  main.py     FastAPI app, CORS, router wiring, startup hook
```
