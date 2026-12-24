# InteractUp — Interactive 3D Student Arena & Community Platform

Full-stack web platform for **InteractUp** combining a **Next.js 16 / React 19 / Three.js** frontend with a **FastAPI / SQLAlchemy / Neon PostgreSQL** backend. Features an interactive 3D mascot hero over a global procedural GLSL wispy nebula background, a 5-second native intro sequence, a floating AI assistant orb, a 30-second Speaker Booth, national competitions, Streak Arena, live industry projects, Startup Launchpad & Mind Nutrients, Pan-India Campus Chapters, University Immersion Program (New Delhi), National Core Committee & Career Vault, instant JWT authentication, Account Hub (`/profile`), Notifications, Command Palette search (`Ctrl+K`), and Daily Streak tracking.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js `16.5.3` (Turbopack), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`, Three.js `0.188.0`, `@react-three/fiber` `9.8.2`, `@react-three/drei` `10.7.9`, Framer Motion `15.0.3`, GSAP `3.15.1`, `lucide-react`, `next-themes` |
| **Backend** | FastAPI, Uvicorn, Pydantic, SQLAlchemy, `psycopg[binary]`, `bcrypt`, `pyjwt`, `httpx`, `python-dotenv`, `google-genai`, `python-multipart` |
| **Database & Storage** | Neon PostgreSQL (accounts, registrations, applications, co-founder listings, Mind Nutrients, immersion proposals, Speaker Booth sessions, streaks) + `backend/data.json` (catalog & community store) |
| **AI Assistant** | Live chat via `POST /api/assistant/chat` using `google-genai` (optional OpenAI fallback or local context-aware fallback when no API key is configured) |

---

## Directory Structure

```text
interactup/
├── README.md
├── CURRENT_STATUS.md                 # Temporary snapshot notes (optional)
├── backend/
│   ├── main.py                       # FastAPI app, CORS, catalog/form routes, Speaker Booth, AI chat
│   ├── ecosystem_routes.py           # Arena, certificates, co-founder, Mind Nutrients, immersion, committee
│   ├── auth_routes.py                # /api/auth/signup, /signin, /me (bcrypt + HS256 JWT)
│   ├── profile_routes.py             # /api/profile/me, /activity, /change-password, DELETE /me
│   ├── search_streak_routes.py       # /api/search & /api/streak/me
│   ├── database.py                   # SQLAlchemy engine/session setup (Neon PostgreSQL)
│   ├── models.py                     # ORM tables (8 tables)
│   ├── data.json                     # Seeded catalog & community data store (do not overwrite)
│   ├── requirements.txt              # Python dependencies
│   └── .env                          # Local secrets (NEVER commit)
└── frontend/
    ├── package.json
    ├── next.config.ts
    ├── tsconfig.json
    ├── .env.local                    # Local frontend env (NEVER commit)
    ├── public/
    │   ├── actions/                  # Native alpha WebM mascot clips & idle.png
    │   │   ├── greeting.webm
    │   │   ├── waving.webm
    │   │   ├── talking.webm
    │   │   ├── thinking.webm
    │   │   └── idle.png
    │   ├── images/                   # branding/, committee/, gallery/, initiatives/
    │   └── models/boy_avatar.glb
    └── src/
        ├── app/                      # 14 App Router pages (+ _not-found)
        │   ├── page.tsx              # Home lounge (3D hero, intro, ecosystem grid, CTA)
        │   ├── globals.css           # Midnight Neon & Light Mode tokens, outward card glow, justified copy
        │   ├── layout.tsx            # Root providers (Theme, Auth, Notification, Mascot)
        │   ├── ecosystem/page.tsx    # Pathways, 13 initiatives, Circle Quiz, LinkedIn builder, Gallery, FAQs
        │   ├── speak/page.tsx        # 30-second Speaker Booth & scorecard
        │   ├── compete/page.tsx      # Competitions & registration modal
        │   ├── arena/page.tsx        # Streak Arena frontier map, simulator & certificate lookup
        │   ├── projects/page.tsx     # Paid live industry sprints & application modal
        │   ├── launchpad/page.tsx    # Startup Launchpad, Co-Founder matching & Mind Nutrients
        │   ├── campuses/page.tsx     # Regional campus hubs & chapter launch inquiry
        │   ├── immersion/page.tsx    # New Delhi Immersion Program, estimator & proposal form
        │   ├── committee/page.tsx    # Core Committee directory, Career Vault, tasks & peer ratings
        │   ├── portal/page.tsx       # Member portal route
        │   ├── profile/page.tsx      # Account Hub (Overview, Activity, Speaking History, Security, Preferences)
        │   ├── signin/page.tsx       # Sign In
        │   └── signup/page.tsx       # Sign Up
        ├── components/
        │   ├── AppShell.tsx          # Global HeroAtmosphere + Navbar + main offset + Footer + FloatingChatButton
        │   ├── Navbar.tsx            # Collapsible left icon rail, expanded Ctrl+K search, streak, bell, theme, profile
        │   ├── HeroAtmosphere.tsx    # Fixed global domain-warped fBM GLSL wispy nebula shader
        │   ├── HeroIntro.tsx         # 5-second native intro choreography (/?intro=1 to replay)
        │   ├── ParticleText.tsx      # Interactive 4-line canvas headline
        │   ├── CommandPalette.tsx    # Ctrl+K / Cmd+K quick search modal
        │   ├── FloatingChatButton.tsx# Compact 3D circular robot AI chat drawer
        │   ├── MascotContext.tsx     # Mascot action, intro phase & orbit shield state
        │   ├── Footer.tsx
        │   ├── ThemeProvider.tsx
        │   ├── ui/Button.tsx         # Contained internal ripple/vibration CTA button
        │   └── three/
        │       ├── InteractUpWorld.tsx  # 3D canvas, orbital rings & revolving badges
        │       └── InteractUpBoy.tsx    # Native alpha mascot rendering
        ├── context/
        │   ├── AuthContext.tsx
        │   └── NotificationContext.tsx
        ├── hooks/
        │   └── useVoiceAssistant.ts
        └── lib/
            ├── api.ts
            ├── ecosystemApi.ts
            ├── ecosystemData.ts
            └── demoSession.ts
```

> **Note on workspace layout:** Under `D:\INTERACT-UP\`, portable Node (`v22.24.0`) lives in `..\tools\nodejs`, and source mascot assets live outside this folder in `..\boy_model` and `..\boy_action`.

---

## Database Tables (`backend/models.py`)

When `DATABASE_URL` is configured, SQLAlchemy manages these PostgreSQL tables:
- `users`
- `registrations`
- `project_applications`
- `cofounder_listings`
- `mind_nutrients_applications`
- `immersion_proposals`
- `speaker_booth_sessions`
- `user_streaks`

---

## Key Backend API Endpoints

| Area | Endpoints |
| :--- | :--- |
| **System** | `GET /health`, `GET /api/health` |
| **Auth** | `POST /api/auth/signup`, `POST /api/auth/signin`, `GET /api/auth/me` |
| **Profile** | `GET /api/profile/me`, `PATCH /api/profile/me`, `GET /api/profile/activity`, `POST /api/profile/change-password`, `DELETE /api/profile/me` |
| **Search & Streak** | `GET /api/search?q=...`, `GET /api/streak/me` |
| **Core Arena** | `GET /api/events`, `POST /api/register`, `GET /api/projects`, `POST /api/projects/apply`, `GET /api/campuses`, `POST /api/campuses/inquiry`, `POST /api/speaker-booth/analyze`, `POST /api/assistant/chat` |
| **Ecosystem** | `GET /api/certificates/{cert_id}`, `GET /api/arena`, `POST /api/arena/challenges`, `GET /api/cofounder-matches`, `POST /api/cofounder-matches`, `POST /api/mind-nutrients/apply`, `POST /api/immersion/proposal`, `GET /api/committee`, `POST /api/committee/members`, `PATCH /api/committee/members/{member_id}`, `POST /api/committee/points`, `POST /api/committee/logs/{log_id}/revoke`, `POST /api/committee/tasks`, `POST /api/committee/tasks/{task_id}/claim`, `POST /api/committee/reviews`, `GET /api/committee/reviews`, `POST /api/committee/offer-letters`, `GET /api/committee/offer-letters`, `PATCH /api/committee/vault-thresholds`, `POST /api/events`, `POST /api/collaborations` |

Interactive API documentation is available locally at `http://127.0.0.1:8000/docs`.

---

## Environment Variables (Placeholders Only)

> **Never commit real `.env` or `.env.local` files to GitHub.**

### Backend — `backend/.env`

```env
# Environment mode (development | production)
ENVIRONMENT=development

# Required for PostgreSQL persistence (existing Neon connection string with SSL)
DATABASE_URL=postgresql://<user>:<password>@<neon-host>/<dbname>?sslmode=require

# Required in production for JWT signing (accepts JWT_SECRET_KEY or JWT_SECRET)
JWT_SECRET_KEY=<your-long-random-jwt-secret>

# Required in production — deployed Vercel origin for CORS
FRONTEND_URL=https://<your-app>.vercel.app
# CORS_ORIGINS=https://<optional-custom-domain>

# Optional — enables live AI chat via google-genai (recommended)
GEMINI_API_KEY=<your-gemini-api-key>
# GEMINI_MODEL=<optional-model-override>

# Optional fallback — enables live AI chat via OpenAI if GEMINI_API_KEY is unset
OPENAI_API_KEY=<your-openai-api-key>
# OPENAI_MODEL=gpt-4o-mini

# Optional — Cloudinary media storage (backend only — NEVER expose secret to frontend)
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-cloudinary-api-key>
CLOUDINARY_API_SECRET=<your-cloudinary-api-secret>
```

### Frontend — `frontend/.env.local`

```env
# Base URL of the FastAPI backend
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000

# Optional (future Cloudinary integration — not yet wired in frontend code)
# NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=<your-cloud-name>
```

---

## Local Setup

### 1. Backend (FastAPI on `http://127.0.0.1:8000`)

**PowerShell (Windows):**
```powershell
cd D:\INTERACT-UP\interactup\backend

# Create & activate virtual environment (skip if .venv already exists)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Ensure backend/.env exists with your placeholders filled in, then start Uvicorn:
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

**macOS / Linux:**
```bash
cd interactup/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Verify health: `http://127.0.0.1:8000/api/health` → `{"status":"ok"}`.

### 2. Frontend (Next.js on `http://localhost:3000`)

**PowerShell (Windows, using portable Node in `D:\INTERACT-UP\tools\nodejs`):**
```powershell
$env:PATH = "D:\INTERACT-UP\tools\nodejs;$env:PATH"
cd D:\INTERACT-UP\interactup\frontend

npm install
npm run dev -- -p 3000
```

**Production build check:**
```powershell
npx tsc --noEmit
npm run build
npm run start -- -p 3000
```

**Useful URLs:**
- App Home: `http://localhost:3000`
- Replay 5-second intro anytime: `http://localhost:3000/?intro=1`
- API Docs: `http://127.0.0.1:8000/docs`

---

## Deployment Guide

### 1. GitHub (Source Control)
> Currently `D:\INTERACT-UP\interactup` has no root `.git` or root `.gitignore` (`frontend/.gitignore` exists).

1. Create a root `.gitignore` before running `git init` so secrets and heavy artifacts are excluded:
   ```gitignore
   .env
   .env.*
   backend/.env
   frontend/.env.local
   backend/.venv/
   backend/__pycache__/
   frontend/node_modules/
   frontend/.next/
   frontend/tsconfig.tsbuildinfo
   *.pyc
   .DS_Store
   ```
2. Initialize, commit, and push:
   ```bash
   cd D:\INTERACT-UP\interactup
   git init
   git add .
   git status   # Confirm NO .env, .env.local, .venv, or node_modules appear!
   git commit -m "Initial InteractUp full-stack release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

### 2. Neon PostgreSQL (Database)
1. Sign in to [Neon](https://neon.tech) and create a new project/database.
2. Copy the **Pooled** or **Direct** PostgreSQL connection string (with `?sslmode=require`).
3. Set it as `DATABASE_URL` in your local `backend/.env` and in **Railway → Variables**.
4. Tables (`users`, `registrations`, `project_applications`, `cofounder_listings`, `mind_nutrients_applications`, `immersion_proposals`, `speaker_booth_sessions`, `user_streaks`) are created automatically on FastAPI startup via SQLAlchemy.

### 3. Railway (FastAPI Backend)
1. Sign in to [Railway](https://railway.app) → **New Project → Deploy from GitHub Repo** and select your repository.
2. Open the service **Settings**:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Healthcheck Path:** `/health` (also serves `/api/health` and `/docs`)
3. Under **Variables**, add:
   - `ENVIRONMENT=production`
   - `DATABASE_URL` (your existing Neon connection string)
   - `JWT_SECRET_KEY` (a strong randomly generated secret)
   - `FRONTEND_URL` (your live Vercel URL, e.g., `https://<your-app>.vercel.app`)
   - `GEMINI_API_KEY` (optional, for live AI chat)
   - `OPENAI_API_KEY` (optional fallback)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional, backend-only)
4. Generate a public Railway domain (e.g., `https://<your-backend>.up.railway.app`) and confirm `/health` returns `{"status":"ok"}`.
5. **Pre-configured deployment files:**
   - `backend/railway.toml` and `backend/Procfile` already specify `uvicorn main:app --host 0.0.0.0 --port $PORT` (no `--reload`) and `/health` healthchecks.
   - Startup performs a non-destructive read-only connectivity check (`SELECT 1`) — `create_all()` / `ALTER TABLE` are **disabled** unless `RUN_DB_INIT=true` is explicitly set.
   - `backend/data.json` is excluded from GitHub via `.gitignore`—attach a **Railway Persistent Volume** if you need catalog/committee updates persisted across redeploys.
   - See [deployment/deployment_assessment.md](deployment/deployment_assessment.md) for the full pre-deployment audit.

### 4. Vercel (Next.js Frontend)
1. Sign in to [Vercel](https://vercel.com) → **Add New Project** → import the same GitHub repository.
2. Configure the project:
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next` (default)
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_API_URL=https://<your-backend>.up.railway.app`
4. Deploy and copy your Vercel URL (`https://<your-app>.vercel.app`). Make sure this exact origin is allowed by your backend CORS configuration in Railway.

### 5. Cloudinary (Media Hosting — Optional / Planned)
All mascot clips (`public/actions/*.webm`), `public/models/boy_avatar.glb`, and images (`public/images/*`) are currently served directly as local static assets from `frontend/public/`. To offload large media to [Cloudinary](https://cloudinary.com) later:

1. Create a Cloudinary account and copy your **Cloud Name**, **API Key**, and **API Secret**.
2. Upload assets from `frontend/public/images/` and `frontend/public/actions/` into folders such as `interactup/images` and `interactup/actions`.
3. Add placeholders to your host environment variables (Railway & Vercel):
   - Backend (Railway): `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Frontend (Vercel): `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
4. When wiring Cloudinary URLs into `next.config.ts`, allow the domain:
   ```ts
   images: {
     remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
   },
   ```
5. Update image/video URL references to serve from `https://res.cloudinary.com/<cloud-name>/...` (keeping CORS headers enabled if loading textures/WebM videos inside Three.js).
