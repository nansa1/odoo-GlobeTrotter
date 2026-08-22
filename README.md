# GlobeTrotter

A full-stack travel-planning app: multi-city itineraries, day-by-day activities, automatic budget breakdowns, an AI trip planner, sharable public itineraries, and role-based admin tooling.

**Stack:** React + TypeScript + Tailwind CSS (frontend) · FastAPI + SQLAlchemy + SQLite (backend)

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Backend](#backend)
  - [Data Model](#data-model)
  - [Auth & Permissions](#auth--permissions)
  - [Routers](#routers)
  - [AI Trip Planner](#ai-trip-planner)
- [Frontend](#frontend)
  - [Structure](#structure)
  - [Routing & Guards](#routing--guards)
  - [Theming](#theming)
- [Setup](#setup)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
  - [First-Time Admin Setup](#first-time-admin-setup)
  - [Environment Variables](#environment-variables)
- [Known Fixes](#known-fixes)

---

## Architecture Overview

```
┌─────────────────────┐        ┌──────────────────────────┐
│   React frontend     │  REST  │      FastAPI backend      │
│  (Vite, port 5173)   │◄──────►│      (port 8000)          │
└─────────────────────┘  JSON  └──────────────────────────┘
                                            │
                                    SQLAlchemy ORM
                                            │
                                      SQLite (app.db)
```

In development, the frontend (`:5173`) and backend (`:8000`) run as two
processes and talk over CORS. In production, `npm run build` outputs
`frontend/dist`, and `app/main.py` serves that directory directly — one
process, one port, no CORS needed. Auth is a bearer JWT stored in
`localStorage`, attached to every request by an axios interceptor
(`frontend/src/api/client.ts`).

---

## Backend

### Data Model

Three tables carry the actual travel-planning data, kept intentionally
minimal:

| Table | Purpose |
|---|---|
| `trips` | A journey: name, dates, description, cover photo, public-share flag/token. `status` (upcoming/ongoing/completed) is computed from today's date vs. the trip's date range — never stored, so it's never stale. |
| `stops` | A city within a trip, ordered (`order_index`), with its own date range. |
| `activities` | A thing to do within a stop: name, category, cost, `day_number` (which day of that stop). |

Plus supporting tables:

- **`users` / `roles` / `permissions`** — RBAC (see below).
- **`catalog_cities` / `catalog_activities`** — seeded, read-only reference data (popular cities + example activities) used by the City/Activity search screens. Separate from a user's actual trip data.
- **`community_posts` / `community_likes`** — the Community tab: shared, non-owned data visible to every user.
- **`setup_state`** — a single row tracking whether first-time admin setup has run.

### Auth & Permissions

Role-based access control, not hardcoded role checks:

- **Permissions** are string codes (`"users:manage"`, `"admin:analytics"`, etc.) stored as rows, not an enum in code.
- **Roles** are named bundles of permissions — also rows, so you can add a new role from the UI without touching code.
- **Users** hold one or more roles.
- `get_current_user` (in `app/core/deps.py`) re-reads the user's roles/permissions from the database on **every request** rather than trusting stale JWT claims — the JWT only proves *who* you are, the DB is the source of truth for *what you can do*. Revoking a role takes effect on the user's very next request, no re-login required.
- `require_permission(*codes)` / `require_role(*names)` are FastAPI dependencies that gate individual routes.

### Routers

All under `/api`:

| Router | What it does |
|---|---|
| `auth.py` | Register, login, change password. |
| `setup.py` | First-time setup wizard — see [First-Time Admin Setup](#first-time-admin-setup). |
| `users.py` | System Settings → Users: create/edit/disable/delete accounts, assign roles, force password resets, avatar upload. Gated on `users:*` permissions. |
| `roles.py` | System Settings → Roles: create/edit roles and their permission sets. |
| `trips.py` | The core CRUD: trips, stops, activities, plus `/trips/{id}/budget-summary` (cost totals by category and by stop). Every read/write is scoped to the requesting user's own trips. |
| `catalog.py` | Read-only search over the seeded city/activity reference data. |
| `community.py` | Community tab: posts + likes, with server-side search/filter/sort. |
| `share.py` | Public/read-only itinerary links (`/share/{token}`, no auth) and a "copy trip" endpoint that clones a shared trip into the viewer's own account. |
| `admin.py` | Read-only platform analytics (trip counts, popular cities/categories, trends over time). Gated on `admin:analytics`. |
| `ai_plan.py` | AI trip planner — see below. |

### AI Trip Planner

`POST /api/trips/ai-plan` takes a short trip brief (destination hint, dates,
budget hint, traveler count) and returns a **draft** itinerary — nothing is
saved yet. One call to Gemini (`responseMimeType: application/json`, schema
spelled out in the prompt to mirror `Trip`/`Stop`/`Activity` field-for-field),
then a server-side coercion pass (`_coerce_plan`) that clamps stop dates
into the trip's range, renumbers `day_number` sequentially per stop, and
defaults any cost that doesn't parse to `0` — this never raises for a bad
field, it fixes the field, and sets a `warning` on the draft if it had to.

The frontend holds that draft in local component state, lets the user drop
a stop or activity, then calls `POST /api/trips/ai-plan/confirm` — that's
the only step that touches the database, in a single transaction (a `Trip`
plus all its `Stop`/`Activity` rows, or nothing).

Requires `GEMINI_API_KEY` (see [Environment Variables](#environment-variables)). Without it, the endpoint returns a clean 503 rather than crashing.

---

## Frontend

### Structure

```
src/
├── api/            One file per resource (trips.ts, users.ts, aiPlan.ts, ...),
│                   thin wrappers around axios + TS types matching backend schemas.
├── components/      Shared primitives: Button, Input, Alert, Badge, Modal,
│                   AppLayout (sidebar), plus feature widgets (BudgetChart,
│                   CityPickerModal, ShareModal, ...).
├── context/          AuthContext (current user, login/logout, permission
│                   checks), SetupContext (first-time-setup status).
├── pages/            One file per screen — Dashboard, MyTrips, CreateTrip,
│                   Profile, Community, AdminPanel, plus trips/ for the
│                   itinerary-specific screens (Builder, View, Calendar,
│                   PublicItineraryView, AiPlanTrip) and setup/ and
│                   system-settings/.
├── routes/           Route guards — ProtectedRoute (login + optional
│                   permission check), GuestRoute (login/register only
│                   reachable when logged out), SetupGate (see below).
├── theme.css         Design tokens (colors, radius, shadows) as CSS
│                   variables — the one file to edit to re-skin the app.
└── types.ts          Shared TypeScript interfaces matching backend Pydantic schemas.
```

### Routing & Guards

- **`ProtectedRoute`** — requires a logged-in user; optionally requires specific permissions (redirects to `/unauthorized` if missing).
- **`GuestRoute`** — the inverse, for `/login` and `/register`: redirects away if already logged in.
- **`SetupGate`** — wraps the entire app. If no admin account exists yet, forces every route to `/setup` regardless of what URL was requested. Reads shared state from `SetupContext` (see [Known Fixes](#known-fixes) for why this used to be per-component local state).

### Theming

Every color, radius, and shadow in the app resolves through CSS variables
defined once in `src/theme.css`, wired into Tailwind via
`tailwind.config.js` (`bg-primary`, `text-ink`, `rounded-card`, etc.).
Re-skinning the whole app — including a dark theme — means editing that one
file; no component hardcodes a hex value.

---

## Setup

### Backend Setup

```bash
cd app
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env           # then edit .env — see Environment Variables below
uvicorn app.main:app --reload --port 8000
```

On first boot, the backend creates `app.db` (SQLite) and all tables
automatically (`Base.metadata.create_all` in `app/main.py`'s lifespan
handler), and seeds the reference-data catalog (cities/activities) via
`app/seed.py`. No manual migration step for a fresh install.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173, proxies API calls to :8000
```

For production:

```bash
npm run build                  # outputs frontend/dist
```

Then run the backend as usual — `app/main.py` serves `frontend/dist`
directly once it exists, so in production it's a single process on one
port with no CORS involved.

### First-Time Admin Setup

The app starts with **zero users**. On first load, `SetupGate` detects this
(`GET /api/setup/status` returns `is_completed: false`) and forces every
route to `/setup`, where you create the first admin account. That endpoint:

1. Creates the user with the system `admin` role (full permissions).
2. Marks setup complete.
3. Logs you straight in (returns a token) — no separate login step.

Every `/api/setup/*` endpoint except `/status` returns `409 Conflict` once
setup is done, so this flow can never be used to create a second admin
behind the login screen. From then on, everyone (including that first
admin) signs in from the normal `/login` page.

### Environment Variables

Backend `.env` (see `app/core/config.py`):

```bash
SECRET_KEY=change-me-to-something-random       # JWT signing secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=720

DATABASE_URL=sqlite:///./app.db

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

GEMINI_API_KEY=                                 # required for the AI trip planner; leave blank to disable it
```

Frontend `.env` (only needed in dev, when frontend and backend run on
different ports):

```bash
VITE_API_URL=http://localhost:8000
```

---

## Known Fixes

**First-time admin setup didn't redirect after account creation (needed a
manual refresh).**

`SetupGate` and `SetupRoute` each fetched `/api/setup/status` independently,
once, on mount, and cached the result in local component state that never
updated afterward. After the admin account was created and the app called
`navigate("/")`, `SetupGate`'s cached state was still `"needs-setup"` from
before the account existed, so it force-redirected straight back to
`/setup` — the form reappeared even though the user was already logged in.
A manual refresh remounted `SetupGate`, which re-fetched and correctly saw
setup was done, landing on the dashboard as expected.

**Fix:** a shared `SetupContext` fetches status once and exposes
`markComplete()`. `FirstTimeSetup` calls it the instant the account is
created, so `SetupGate`/`SetupRoute` flip to `"ready"` immediately — no
refetch, no refresh, no stale state. See `src/context/SetupContext.tsx`.
