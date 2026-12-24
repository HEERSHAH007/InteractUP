from __future__ import annotations

import json
from datetime import datetime
from typing import Any, Literal

import bcrypt
from fastapi import APIRouter, Body, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from auth_routes import get_current_user
from database import get_db
from models import (
    CoFounderListing,
    ImmersionProposal,
    MindNutrientsApplication,
    ProjectApplication,
    Registration,
    SpeakerBoothSession,
    User,
)

profile_router = APIRouter(prefix="/api/profile", tags=["Profile & Account Hub"])


def _iso(dt: datetime | None) -> str:
    return dt.isoformat() if isinstance(dt, datetime) else ""


def _parse_skills(raw: str | None) -> list[str]:
    if not raw:
        return []
    return [item.strip() for item in raw.split(",") if item.strip()]


def _serialize_full_profile(user: User) -> dict[str, Any]:
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "created_at": _iso(user.created_at),
        "bio": user.bio or "",
        "college": user.college or "",
        "campus_chapter": user.campus_chapter or "",
        "skills": _parse_skills(user.skills),
        "github_url": user.github_url or "",
        "linkedin_url": user.linkedin_url or "",
        "theme_preference": user.theme_preference if user.theme_preference in {"dark", "light"} else "dark",
        "notifications_email": True if user.notifications_email is None else bool(user.notifications_email),
        "notifications_activity": True if user.notifications_activity is None else bool(user.notifications_activity),
    }


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    bio: str | None = Field(default=None, max_length=600)
    college: str | None = Field(default=None, max_length=180)
    campus_chapter: str | None = Field(default=None, max_length=120)
    skills: list[str] | str | None = None
    github_url: str | None = Field(default=None, max_length=300)
    linkedin_url: str | None = Field(default=None, max_length=300)
    theme_preference: Literal["dark", "light"] | None = None
    notifications_email: bool | None = None
    notifications_activity: bool | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=72)
    new_password: str = Field(..., min_length=6, max_length=72)


class DeleteAccountRequest(BaseModel):
    password: str = Field(..., min_length=1, max_length=72)


@profile_router.get("/me")
def get_my_profile(current_user: User = Depends(get_current_user)) -> dict[str, Any]:
    return _serialize_full_profile(current_user)


@profile_router.patch("/me")
def update_my_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    user = db.get(User, current_user.id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    if payload.full_name is not None:
        cleaned = payload.full_name.strip()
        if len(cleaned) < 2:
            raise HTTPException(status_code=400, detail="Full name must be at least 2 characters.")
        user.full_name = cleaned
    if payload.bio is not None:
        user.bio = payload.bio.strip() or None
    if payload.college is not None:
        user.college = payload.college.strip() or None
    if payload.campus_chapter is not None:
        user.campus_chapter = payload.campus_chapter.strip() or None
    if payload.skills is not None:
        if isinstance(payload.skills, list):
            clean_tags = [s.strip() for s in payload.skills if s.strip()][:20]
        else:
            clean_tags = [s.strip() for s in payload.skills.split(",") if s.strip()][:20]
        # preserve order, deduplicate case-insensitively
        dedup: list[str] = []
        seen: set[str] = set()
        for tag in clean_tags:
            low = tag.lower()
            if low not in seen:
                seen.add(low)
                dedup.append(tag[:40])
        user.skills = ", ".join(dedup) if dedup else None
    if payload.github_url is not None:
        user.github_url = payload.github_url.strip() or None
    if payload.linkedin_url is not None:
        user.linkedin_url = payload.linkedin_url.strip() or None
    if payload.theme_preference is not None:
        user.theme_preference = payload.theme_preference
    if payload.notifications_email is not None:
        user.notifications_email = payload.notifications_email
    if payload.notifications_activity is not None:
        user.notifications_activity = payload.notifications_activity

    db.add(user)
    db.commit()
    db.refresh(user)
    return _serialize_full_profile(user)


@profile_router.get("/activity")
def get_my_activity(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    uid = current_user.id
    email = current_user.email.lower()

    regs = db.scalars(
        select(Registration)
        .where(or_(Registration.user_id == uid, Registration.email == email))
        .order_by(Registration.created_at.desc())
    ).all()

    apps = db.scalars(
        select(ProjectApplication)
        .where(or_(ProjectApplication.user_id == uid, ProjectApplication.email == email))
        .order_by(ProjectApplication.created_at.desc())
    ).all()

    cofounders = db.scalars(
        select(CoFounderListing)
        .where(or_(CoFounderListing.user_id == uid, CoFounderListing.email == email))
        .order_by(CoFounderListing.created_at.desc())
    ).all()

    mind_apps = db.scalars(
        select(MindNutrientsApplication)
        .where(
            or_(
                MindNutrientsApplication.user_id == uid,
                MindNutrientsApplication.email == email,
            )
        )
        .order_by(MindNutrientsApplication.created_at.desc())
    ).all()

    immersions = db.scalars(
        select(ImmersionProposal)
        .where(or_(ImmersionProposal.user_id == uid, ImmersionProposal.email == email))
        .order_by(ImmersionProposal.created_at.desc())
    ).all()

    speaking = db.scalars(
        select(SpeakerBoothSession)
        .where(or_(SpeakerBoothSession.user_id == uid, SpeakerBoothSession.email == email))
        .order_by(SpeakerBoothSession.created_at.desc())
    ).all()

    def _parse_feedback(raw: str) -> list[str]:
        try:
            data = json.loads(raw)
            return [str(x) for x in data] if isinstance(data, list) else []
        except Exception:
            return []

    return {
        "summary": {
            "competitions_joined": len(regs),
            "projects_applied": len(apps),
            "speaking_sessions": len(speaking),
            "cofounder_listings": len(cofounders),
            "submissions_total": len(mind_apps) + len(immersions),
        },
        "registrations": [
            {
                "id": r.registration_id,
                "event_id": r.event_id,
                "event_title": r.event_title,
                "college": r.college,
                "track": r.track,
                "status": r.status,
                "created_at": _iso(r.created_at),
            }
            for r in regs
        ],
        "project_applications": [
            {
                "id": a.application_id,
                "project_id": a.project_id,
                "project_title": a.project_title,
                "college": a.college,
                "year_of_study": a.year_of_study,
                "status": a.status,
                "created_at": _iso(a.created_at),
            }
            for a in apps
        ],
        "cofounder_listings": [
            {
                "id": c.match_id,
                "idea_title": c.idea_title,
                "idea_summary": c.idea_summary,
                "skills_have": c.skills_have,
                "skills_needed": c.skills_needed,
                "stage": c.stage,
                "status": c.status,
                "created_at": _iso(c.created_at),
            }
            for c in cofounders
        ],
        "mind_nutrients_applications": [
            {
                "id": m.application_id,
                "college": m.college,
                "domain": m.domain,
                "teach_topic": m.teach_topic,
                "status": m.status,
                "created_at": _iso(m.created_at),
            }
            for m in mind_apps
        ],
        "immersion_proposals": [
            {
                "id": i.proposal_id,
                "institution": i.institution,
                "days": i.days,
                "students": i.students,
                "tier": i.tier,
                "estimated_total_inr": i.estimated_total_inr,
                "status": i.status,
                "created_at": _iso(i.created_at),
            }
            for i in immersions
        ],
        "speaker_booth_sessions": [
            {
                "id": s.id,
                "transcript_preview": s.transcript_preview,
                "duration_seconds": s.duration_seconds,
                "word_count": s.word_count,
                "wpm": s.wpm,
                "filler_count": s.filler_count,
                "fluency_score": s.fluency_score,
                "confidence_level": s.confidence_level,
                "feedback": _parse_feedback(s.feedback_json),
                "created_at": _iso(s.created_at),
            }
            for s in speaking
        ],
    }


@profile_router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    user = db.get(User, current_user.id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    try:
        matches = bcrypt.checkpw(
            payload.current_password.encode("utf-8"),
            user.password_hash.encode("utf-8"),
        )
    except ValueError:
        matches = False

    if not matches:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    salt = bcrypt.gensalt()
    user.password_hash = bcrypt.hashpw(payload.new_password.encode("utf-8"), salt).decode("utf-8")
    db.add(user)
    db.commit()
    return {"status": "updated", "message": "Password changed successfully."}


@profile_router.delete("/me")
def delete_my_account(
    payload: DeleteAccountRequest = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    user = db.get(User, current_user.id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    try:
        matches = bcrypt.checkpw(
            payload.password.encode("utf-8"),
            user.password_hash.encode("utf-8"),
        )
    except ValueError:
        matches = False

    if not matches:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect password. Account was not deleted.",
        )

    uid = user.id
    email = user.email.lower()
    for model in (
        Registration,
        ProjectApplication,
        CoFounderListing,
        MindNutrientsApplication,
        ImmersionProposal,
        SpeakerBoothSession,
    ):
        db.execute(delete(model).where(or_(model.user_id == uid, model.email == email)))

    db.delete(user)
    db.commit()
    return {"status": "deleted", "message": "Your account has been permanently deleted."}
