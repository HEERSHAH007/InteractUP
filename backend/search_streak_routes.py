from __future__ import annotations

import json
from datetime import date, datetime, timedelta, timezone
from typing import Any

import jwt
from fastapi import APIRouter, Depends, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth_routes import JWT_ALGORITHM, JWT_SECRET
from database import get_db
from models import (
    CoFounderListing,
    ProjectApplication,
    Registration,
    SpeakerBoothSession,
    User,
    UserStreak,
)

optional_bearer = HTTPBearer(auto_error=False)

QUICK_ROUTES = [
    {
        "id": "route-speak",
        "title": "Speaker Booth",
        "description": "Record a 30-second pitch and get instant pacing & fluency feedback.",
        "href": "/speak",
        "badge": "Practice",
    },
    {
        "id": "route-arena",
        "title": "Streak Arena",
        "description": "Claim frontier blocks, challenge peers to 1v1 duels, and track streaks.",
        "href": "/arena",
        "badge": "Arena",
    },
    {
        "id": "route-launchpad",
        "title": "Startup Launchpad",
        "description": "Find co-founders, test MVPs, and apply to Mind Nutrients cohorts.",
        "href": "/launchpad",
        "badge": "Build",
    },
    {
        "id": "route-ecosystem",
        "title": "InteractUp Ecosystem",
        "description": "Explore all 13 initiatives, Circle quiz, gallery, and announcements.",
        "href": "/ecosystem",
        "badge": "Hub",
    },
    {
        "id": "route-immersion",
        "title": "University Immersion — New Delhi",
        "description": "Experiential leadership cohorts with interactive budget estimator.",
        "href": "/immersion",
        "badge": "Program",
    },
    {
        "id": "route-committee",
        "title": "Committee & Member Portal",
        "description": "National Core Committee directory, appreciation leaderboard & Career Vault.",
        "href": "/committee",
        "badge": "Portal",
    },
    {
        "id": "route-profile",
        "title": "Account Hub",
        "description": "Manage your profile, activity history, speaking logs, and preferences.",
        "href": "/profile",
        "badge": "Account",
    },
    {
        "id": "route-admin",
        "title": "Admin Console",
        "description": "Manage committee roster, tasks, live competitions, and vault thresholds.",
        "href": "/admin",
        "badge": "Console",
    },
]


def _get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(optional_bearer),
    db: Session = Depends(get_db),
) -> User | None:
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.InvalidTokenError:
        return None
    user_id = payload.get("sub")
    if not isinstance(user_id, str) or not user_id:
        return None
    return db.get(User, user_id)


def _matches(query: str, *fields: Any) -> bool:
    if not query:
        return True
    haystack = " ".join(str(f or "") for f in fields).lower()
    return query in haystack


def _build_week_days(active_dates: set[str], today: date) -> list[dict[str, Any]]:
    labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    days: list[dict[str, Any]] = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        iso = d.isoformat()
        days.append(
            {
                "date": iso,
                "label": labels[d.weekday()],
                "day_num": d.day,
                "active": iso in active_dates,
                "is_today": offset == 0,
            }
        )
    return days


def register_search_and_streak_routes(app: Any, store: Any) -> None:
    router = APIRouter(tags=["Search & Streaks"])

    @router.get("/api/search")
    def global_search(
        q: str = Query(default="", max_length=120),
        db: Session = Depends(get_db),
    ) -> dict[str, Any]:
        needle = q.strip().lower()

        events = store.get_events()
        projects = store.get_projects()
        campuses = store.get_campuses()

        competitions_out = [
            {
                "id": e["id"],
                "title": e["title"],
                "description": e.get("summary", ""),
                "meta": f"{e.get('prize_pool', '')} · {e.get('mode', '')}".strip(" ·"),
                "href": "/compete",
                "badge": e.get("category", "Competition"),
            }
            for e in events
            if _matches(needle, e.get("title"), e.get("category"), e.get("summary"), " ".join(e.get("tags", [])))
        ][:6]

        projects_out = [
            {
                "id": p["id"],
                "title": p["title"],
                "description": p.get("summary", ""),
                "meta": f"{p.get('stipend', '')} · {p.get('duration', '')}".strip(" ·"),
                "href": "/projects",
                "badge": p.get("status", "Open"),
            }
            for p in projects
            if _matches(needle, p.get("title"), p.get("partner"), p.get("summary"), " ".join(p.get("tags", [])))
        ][:6]

        # Also include matching live Co-Founder listings from the database
        if needle:
            try:
                listings = db.scalars(select(CoFounderListing).limit(25)).all()
                for item in listings:
                    if len(projects_out) >= 8:
                        break
                    if _matches(needle, item.idea_title, item.idea_summary, item.skills_needed):
                        projects_out.append(
                            {
                                "id": f"cf-{item.match_id}",
                                "title": item.idea_title,
                                "description": item.idea_summary,
                                "meta": f"Startup · {item.stage}",
                                "href": "/launchpad",
                                "badge": "Launchpad",
                            }
                        )
            except Exception:
                pass

        campuses_out = [
            {
                "id": c["id"],
                "title": c["name"],
                "description": f"{c.get('chapter_count', 0)} active chapters · {', '.join(c.get('featured_institutions', [])[:3])}",
                "meta": c.get("region", ""),
                "href": "/campuses",
                "badge": c.get("hub_lead_status", "Hub"),
            }
            for c in campuses
            if _matches(
                needle,
                c.get("name"),
                c.get("region"),
                " ".join(c.get("featured_institutions", [])),
            )
        ][:6]

        routes_out = [
            {
                "id": r["id"],
                "title": r["title"],
                "description": r["description"],
                "meta": r["href"],
                "href": r["href"],
                "badge": r["badge"],
            }
            for r in QUICK_ROUTES
            if _matches(needle, r["title"], r["description"], r["href"], r["badge"])
        ][:8]

        total = len(competitions_out) + len(projects_out) + len(campuses_out) + len(routes_out)
        return {
            "query": q.strip(),
            "total": total,
            "competitions": competitions_out,
            "projects": projects_out,
            "campuses": campuses_out,
            "quick_links": routes_out,
        }

    @router.get("/api/streak/me")
    def get_my_streak(
        current_user: User | None = Depends(_get_optional_user),
        db: Session = Depends(get_db),
    ) -> dict[str, Any]:
        today = datetime.now(timezone.utc).date()
        today_iso = today.isoformat()
        yesterday_iso = (today - timedelta(days=1)).isoformat()

        if current_user is None:
            return {
                "is_guest": True,
                "current_streak": 1,
                "longest_streak": 1,
                "last_active_date": today_iso,
                "week_days": _build_week_days({today_iso}, today),
                "message": "Sign in to build and save your daily streak!",
            }

        row = db.get(UserStreak, current_user.id)
        active_dates: set[str] = set()

        # Fold in real dates from recent activity in case user already submitted actions
        for model in (Registration, ProjectApplication, SpeakerBoothSession):
            try:
                created_list = db.scalars(
                    select(model.created_at).where(model.user_id == current_user.id)
                ).all()
                for dt in created_list:
                    if isinstance(dt, datetime):
                        active_dates.add(dt.date().isoformat())
            except Exception:
                pass

        if row is None:
            active_dates.add(today_iso)
            # Compute consecutive streak ending today from gathered dates
            streak_val = 0
            cursor = today
            while cursor.isoformat() in active_dates:
                streak_val += 1
                cursor -= timedelta(days=1)
            streak_val = max(1, streak_val)

            row = UserStreak(
                user_id=current_user.id,
                current_streak=streak_val,
                longest_streak=streak_val,
                last_active_date=today_iso,
                active_dates_json=json.dumps(sorted(active_dates)[-60:]),
                updated_at=datetime.now(timezone.utc),
            )
            db.add(row)
            db.commit()
            db.refresh(row)
        else:
            try:
                stored = json.loads(row.active_dates_json or "[]")
                if isinstance(stored, list):
                    active_dates.update(str(x) for x in stored)
            except Exception:
                pass

            changed = False
            if row.last_active_date != today_iso:
                if row.last_active_date == yesterday_iso:
                    row.current_streak = int(row.current_streak) + 1
                else:
                    row.current_streak = 1
                row.last_active_date = today_iso
                row.longest_streak = max(int(row.longest_streak), int(row.current_streak))
                changed = True

            if today_iso not in active_dates:
                active_dates.add(today_iso)
                changed = True

            if changed:
                row.active_dates_json = json.dumps(sorted(active_dates)[-60:])
                row.updated_at = datetime.now(timezone.utc)
                db.add(row)
                db.commit()
                db.refresh(row)

        return {
            "is_guest": False,
            "current_streak": int(row.current_streak),
            "longest_streak": int(row.longest_streak),
            "last_active_date": row.last_active_date,
            "week_days": _build_week_days(active_dates, today),
            "message": "Daily Streak • Come back tomorrow to keep it going!",
        }

    app.include_router(router)
