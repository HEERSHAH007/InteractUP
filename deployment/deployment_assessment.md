# InteractUp — Production Deployment Assessment

> **Generated:** 2026-12-24  
> **Repository Root:** `D:\INTERACT-UP\interactup`  
> **Target Architecture:** GitHub → Vercel (`frontend/`) + Railway (`backend/`) + Neon PostgreSQL + Cloudinary

---

## 1. Repository Layout & Entry Points

| Component | Path | Status |
| :--- | :--- | :--- |
| **Frontend** | `D:\INTERACT-UP\interactup\frontend` | Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`, Three.js `0.188.0`, R3F `9.8.2` |
| **Package Manager & Lockfile** | `frontend/package-lock.json` | `npm` (`package-lock.json` present; no `pnpm-lock.yaml` or `yarn.lock`) |
| **Frontend Build / Start** | `next build` / `next start` | Type-check: `npx tsc --noEmit` (passes with 0 errors across 17 static routes + `/icon.png`) |
| **Backend** | `D:\INTERACT-UP\interactup\backend` | FastAPI `0.168.4`, Uvicorn `0.58.0`, SQLAlchemy `2.1.10`, `psycopg[binary]` `3.3.11` |
| **FastAPI Entry Point** | `backend/main.py` (`main:app`) | **Important:** Entry point is **`main:app`** (not `app.main:app`) because `main.py` sits directly inside `backend/` |
| **Backend Modules** | `main.py`, `ecosystem_routes.py`, `auth_routes.py`, `profile_routes.py`, `search_streak_routes.py`, `database.py`, `models.py` | Modular FastAPI routers + SQLAlchemy ORM |
| **Local Data Store** | `backend/data.json` | Seeded catalog & community records (excluded from Git via `.gitignore`; **do not modify/overwrite**) |

---

## 2. Database & Migrations Assessment

- **Current Database:** **Neon PostgreSQL** (remote SSL PostgreSQL, **not** SQLite).
- **Driver:** `psycopg[binary]` (`3.3.11`), URL automatically normalized by `database.py` from `postgres://` or `postgresql://` to `postgresql+psycopg://`, enforcing `?sslmode=require` on `neon.tech` hosts if omitted.
- **ORM Models (`backend/models.py`):** 8 tables (`users`, `registrations`, `project_applications`, `cofounder_listings`, `mind_nutrients_applications`, `immersion_proposals`, `speaker_booth_sessions`, `user_streaks`).
- **Alembic Status:** **No** `alembic/` directory or `alembic.ini` exists yet.
- **Startup Schema Safety Finding:** Previously, `main.py`'s `lifespan` invoked `init_db()`, which executed `Base.metadata.create_all(bind=engine)` and 9 `ALTER TABLE users ADD COLUMN IF NOT EXISTS ...` statements on every startup.
  - **Fix applied:** Replaced unconditional startup DDL with non-destructive **`verify_db_connection()`** (`SELECT 1` connectivity check + logging). `init_db()` is now gated behind an explicit `RUN_DB_INIT=true` opt-in flag so production deployments **never** touch the existing Neon schema automatically.

---

## 3. Environment Variables Audit (Names Only — No Secret Values Read)

| File / Service | Variable Name | Purpose |
| :--- | :--- | :--- |
| `backend/.env` (local only) | `DATABASE_URL` | Existing Neon PostgreSQL connection string (`?sslmode=require`) |
| `backend/.env` (local only) | `GEMINI_API_KEY` | Optional — live AI chat via `google-genai` |
| Railway (add in dashboard) | `JWT_SECRET_KEY` (or `JWT_SECRET`) | **Required in production** — strong random HS256 JWT signing secret |
| Railway (add in dashboard) | `FRONTEND_URL` | **Required in production** — deployed Vercel origin (e.g. `https://<app>.vercel.app`) for CORS |
| Railway (add in dashboard) | `ENVIRONMENT` | Set to `production` |
| Railway (optional) | `CORS_ORIGINS` | Comma-separated extra allowed origins |
| Railway (optional) | `GEMINI_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional LLM model override / fallback |
| Railway (optional, future uploads) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Media storage secrets (backend only — never expose secret to frontend) |
| `frontend/.env.local` (local only) | `NEXT_PUBLIC_API_URL` | FastAPI backend base URL (e.g. `https://<backend>.up.railway.app` on Vercel) |
| Vercel (optional, future media) | `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Safe public cloud name only |

---

## 4. `localhost` & API URL Audit

- **Frontend (`frontend/src/`):** **Clean.** Only one fallback reference exists:
  - `src/lib/api.ts:2` — `process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000"`.
  - `src/lib/ecosystemApi.ts` and all pages import `API_BASE_URL` from `src/lib/api.ts`.
  - When `NEXT_PUBLIC_API_URL` is configured on Vercel, zero requests go to `localhost`.
- **Backend (`backend/main.py`):**
  - Previously hardcoded `allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"]`.
  - **Fix applied:** CORS now reads `FRONTEND_URL` (and optional comma-separated `CORS_ORIGINS`) dynamically, stripping trailing slashes while keeping local dev origins in non-production environments.

---

## 5. File Upload & Cloudinary Status

- **Current State:** No `UploadFile` / multipart upload endpoints and no Cloudinary SDK calls currently exist in `backend/` or `frontend/`. All current images (`public/images/*`), mascot clips (`public/actions/*.webm`, `idle.png`), and `public/models/boy_avatar.glb` are served statically from `frontend/public/`.
- **Preparation:** `cloudinary` has been added to `backend/requirements.txt` and placeholders are documented in `backend/.env.example` and `README.md`. Credentials remain backend-only; zero `CLOUDINARY_API_SECRET` references exist in `frontend/`.

---

## 6. Git & Cloud CLI Readiness

- **Git repository:** Not yet initialized at `D:\INTERACT-UP\interactup` (no `.git/` folder).
- **Cloud CLIs installed on this host:** None detected (`git`, `gh`, `vercel`, `railway` are not in `PATH`).
- **Action Required by User:** Install/use Git to push the clean repository to GitHub (confirming `git status` shows **no** `.env`, `.env.local`, `.venv/`, `node_modules/`, or `backend/data.json`), then connect the GitHub repo in **Railway** and **Vercel**.

---

## 7. Exact Production Settings

### Railway (`backend/`)
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT` (configured in `backend/railway.toml` and `backend/Procfile`)
- **Healthcheck Path:** `/health` (also serves `/api/health` and `/docs`)
- **Important Note on `backend/data.json`:** Because `backend/data.json` is excluded from GitHub per security policy, mount a **Railway Persistent Volume** or securely seed `data.json` on the container if catalog/committee routes backed by `data.json` are needed in production.

### Vercel (`frontend/`)
- **Framework Preset:** Next.js (auto-detected)
- **Root Directory:** `frontend`
- **Build Command:** `next build`
- **Environment Variable:** `NEXT_PUBLIC_API_URL=https://<your-railway-service>.up.railway.app`
- **Post-Deploy Step:** Copy the live Vercel URL (`https://<your-app>.vercel.app`) into Railway's `FRONTEND_URL` variable so CORS allows browser requests.

---

## 8. Secret Pattern Scan

- **Result:** `0` hardcoded API keys, database connection strings, or private keys found in any tracked source file (`.ts`, `.tsx`, `.js`, `.mjs`, `.py`, `.json`, `.md`).
- **Protected Unchanged Files:** `backend/.env`, `backend/data.json`, `HeroAtmosphere.tsx`, `InteractUpBoy.tsx`, circular podium (`NeonPlatform`), and `frontend/public/actions/*`.
