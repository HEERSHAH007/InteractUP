from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, FastAPI, HTTPException, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from auth_routes import get_current_user
from database import SessionLocal
from models import (
    CoFounderListing,
    ImmersionProposal,
    MindNutrientsApplication,
    User,
)

eco_logger = logging.getLogger("interactup.ecosystem")


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def ecosystem_defaults() -> dict[str, Any]:
    return {
        "certificates": [
            {
                "certificate_id": "IU-CERT-2026-001",
                "holder_name": "Aarav Sharma",
                "achievement": "National Fluency & Turncoat Debate Winner",
                "program": "Fluency & Weekend Sessions",
                "streak_level": 7,
                "issued_date": "2026-11-18",
                "institution": "DTU, New Delhi",
                "verification_status": "Verified",
            },
            {
                "certificate_id": "IU-CERT-2026-002",
                "holder_name": "Ananya Iyer",
                "achievement": "Nexus National Hackathon Finalist",
                "program": "Central Arena Championship",
                "streak_level": 5,
                "issued_date": "2026-12-02",
                "institution": "PES University, Bengaluru",
                "verification_status": "Verified",
            },
            {
                "certificate_id": "IU-CERT-2026-003",
                "holder_name": "Rohan Kulkarni",
                "achievement": "Core Committee Executive Tenure Completion",
                "program": "National Core Committee (2025–26)",
                "streak_level": 10,
                "issued_date": "2026-12-10",
                "institution": "COEP, Pune",
                "verification_status": "Verified",
            },
        ],
        "arena_blocks": [
            {
                "id": "BLK-A1",
                "name": "Orator Citadel",
                "zone": "North Ridge",
                "owner": "Aarav Sharma",
                "streak": 7,
                "row": 0,
                "col": 0,
                "event_origin": "Turncoat Debates Final",
                "minted_at": "2026-11-12",
                "status": "Protected",
            },
            {
                "id": "BLK-A2",
                "name": "Cyan Bastion",
                "zone": "North Ridge",
                "owner": "Ananya Iyer",
                "streak": 5,
                "row": 0,
                "col": 1,
                "event_origin": "Impromptu JAM Cup",
                "minted_at": "2026-11-19",
                "status": "Challengeable",
            },
            {
                "id": "BLK-A3",
                "name": "Nexus Keep",
                "zone": "Central Frontier",
                "owner": "Rohan Kulkarni",
                "streak": 10,
                "row": 0,
                "col": 2,
                "event_origin": "National Case League",
                "minted_at": "2026-10-28",
                "status": "Protected",
            },
            {
                "id": "BLK-A4",
                "name": "Press Room Zero",
                "zone": "East Wing",
                "owner": "Unclaimed",
                "streak": 0,
                "row": 0,
                "col": 3,
                "event_origin": "Mock Press Championship",
                "minted_at": "2026-12-01",
                "status": "Open",
            },
            {
                "id": "BLK-B1",
                "name": "Speaker Forge",
                "zone": "West Sector",
                "owner": "Meera Nair",
                "streak": 4,
                "row": 1,
                "col": 0,
                "event_origin": "30s Speaker Booth Sprint",
                "minted_at": "2026-11-26",
                "status": "Challengeable",
            },
            {
                "id": "BLK-B2",
                "name": "Sovereign Core",
                "zone": "Central Frontier",
                "owner": "Kabir Mehta",
                "streak": 8,
                "row": 1,
                "col": 1,
                "event_origin": "Grand Debate Clash",
                "minted_at": "2026-11-05",
                "status": "Challengeable",
            },
            {
                "id": "BLK-B3",
                "name": "Valuation Spire",
                "zone": "Central Frontier",
                "owner": "Unclaimed",
                "streak": 0,
                "row": 1,
                "col": 2,
                "event_origin": "Mind Nutrients Showcase",
                "minted_at": "2026-12-05",
                "status": "Open",
            },
            {
                "id": "BLK-B4",
                "name": "Venture Outpost",
                "zone": "East Wing",
                "owner": "Devanshi Patel",
                "streak": 3,
                "row": 1,
                "col": 3,
                "event_origin": "Startup Pitch Night",
                "minted_at": "2026-12-08",
                "status": "Challengeable",
            },
            {
                "id": "BLK-C1",
                "name": "Spotlight Plaza",
                "zone": "South Rim",
                "owner": "Unclaimed",
                "streak": 0,
                "row": 2,
                "col": 0,
                "event_origin": "Theatre & Storytelling Cup",
                "minted_at": "2026-12-11",
                "status": "Open",
            },
            {
                "id": "BLK-C2",
                "name": "Pulse Gate",
                "zone": "South Rim",
                "owner": "Siddharth Rao",
                "streak": 6,
                "row": 2,
                "col": 1,
                "event_origin": "Fluency Chapter Battle",
                "minted_at": "2026-11-30",
                "status": "Challengeable",
            },
            {
                "id": "BLK-C3",
                "name": "Apex Commons",
                "zone": "South Rim",
                "owner": "Aarav Sharma",
                "streak": 7,
                "row": 2,
                "col": 2,
                "event_origin": "AdMack Creative Challenge",
                "minted_at": "2026-12-09",
                "status": "Protected",
            },
            {
                "id": "BLK-C4",
                "name": "Global Beacon",
                "zone": "Global Wing",
                "owner": "Ananya Iyer",
                "streak": 5,
                "row": 2,
                "col": 3,
                "event_origin": "InteractUp International Meet",
                "minted_at": "2026-12-14",
                "status": "Challengeable",
            },
        ],
        "arena_captures": [
            {
                "id": "CAP-1",
                "block_id": "BLK-C4",
                "block_name": "Global Beacon",
                "player": "Ananya Iyer",
                "action": "Minted permanent block after Global Meet win",
                "timestamp": "2026-12-14T16:30:00Z",
            },
            {
                "id": "CAP-2",
                "block_id": "BLK-C3",
                "block_name": "Apex Commons",
                "player": "Aarav Sharma",
                "action": "Defended 1v1 Turncoat challenge — streak rose to 7",
                "timestamp": "2026-12-09T14:15:00Z",
            },
            {
                "id": "CAP-3",
                "block_id": "BLK-B4",
                "block_name": "Venture Outpost",
                "player": "Devanshi Patel",
                "action": "Captured block in Startup Pitch Night",
                "timestamp": "2026-12-08T18:40:00Z",
            },
        ],
        "arena_challenges": [],
        "cofounder_matches": [
            {
                "match_id": "CFM-DEMO01",
                "name": "Kabir Mehta",
                "email": "kabir@startupdemo.in",
                "idea_title": "CampusMeal Pass",
                "idea_summary": "Subscription hostel tiffin discovery & zero-waste pre-ordering platform for Tier-1 campuses.",
                "skills_have": "Product & GTM",
                "skills_needed": "Full-Stack Next.js, Growth Ops",
                "stage": "MVP Testing",
                "created_at": "2026-12-15T10:00:00Z",
            },
            {
                "match_id": "CFM-DEMO02",
                "name": "Diya Sen",
                "email": "diya@startupdemo.in",
                "idea_title": "MedPrep Voice Coach",
                "idea_summary": "AI viva-voce simulator for medical & nursing students practicing clinical oral exams.",
                "skills_have": "Domain (MBBS) & Research",
                "skills_needed": "AI/ML Engineer, UI/UX Designer",
                "stage": "Idea Validation",
                "created_at": "2026-12-18T08:30:00Z",
            },
        ],
        "mind_nutrients_applications": [],
        "immersion_proposals": [],
        "committee_members": [
            {
                "id": "NCC-2026-01",
                "name": "Megha",
                "role": "President",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Executive Council",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Energetic | People-oriented | Cultivated mind",
                "photo_url": "/images/committee/megha.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-02",
                "name": "Nayna",
                "role": "General Secretary",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Executive Council",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Stoic | Levelheaded optimistic voice | Resolute leader",
                "photo_url": "/images/committee/nayna.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-03",
                "name": "Farahan",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Curious Initiator | Vocal Visionary",
                "photo_url": "/images/committee/farahan.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-04",
                "name": "Nishita",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Driven Dreamer | Articulate Organizer",
                "photo_url": "/images/committee/nishita.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-05",
                "name": "Indhuja",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Dynamic Explorer | Tech Catalyst",
                "photo_url": "/images/committee/indhuja.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-06",
                "name": "Deven",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Resourceful Strategist | Inspiring Collaborator",
                "photo_url": "/images/committee/deven.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-07",
                "name": "Sai",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Meticulous Planner | Operational Anchor",
                "photo_url": "/images/committee/sai.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-08",
                "name": "Ananya",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Eloquent Communicator | Community Builder",
                "photo_url": "/images/committee/ananya.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-09",
                "name": "Somyaditya",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Proactive Networker | Growth Catalyst",
                "photo_url": "/images/committee/somyaditya.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-10",
                "name": "Vedika",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Empathetic Mentor | Creative Thinker",
                "photo_url": "/images/committee/vedika.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-11",
                "name": "Ankur",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Dedicated Student Leader | Empowering Peers",
                "photo_url": "",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-12",
                "name": "Tauheed",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Active Contributor | Youth Engagement Catalyst",
                "photo_url": "",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-13",
                "name": "Dhruv",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Strategic Thinker | Initiative Driver",
                "photo_url": "",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-14",
                "name": "Shreenithi Shanmuganathan",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "New Energy",
                "photo_url": "",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-15",
                "name": "Kritika",
                "role": "Founder's Office",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Founder's Office",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Smart and Responsible",
                "photo_url": "",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
            {
                "id": "NCC-2026-16",
                "name": "Nikhil",
                "role": "Core Member",
                "tenure": "2026–2027",
                "campus": "National Core Committee",
                "department": "Core Committee",
                "appreciation_points": 0,
                "demerit_points": 0,
                "warnings": 0,
                "bio": "Energetic | People-oriented | Cultivated mind",
                "photo_url": "/images/committee/nikhil.png",
                "linkedin_url": "https://www.linkedin.com/company/interactup/",
            },
        ],
        "appreciation_tasks": [
            {
                "id": "TSK-101",
                "title": "Host a 45-min JAM / Turncoat Warmup",
                "category": "Fluency",
                "points": 12,
                "description": "Moderate one weekend speaking circle and submit attendance + winner names.",
                "status": "Open",
                "claimed_by": [],
            },
            {
                "id": "TSK-102",
                "title": "Onboard 1 New Campus Chapter Lead",
                "category": "Expansion",
                "points": 20,
                "description": "Coordinate intro call with an interested college society and log their chapter brief.",
                "status": "Open",
                "claimed_by": ["Meera Nair"],
            },
            {
                "id": "TSK-103",
                "title": "Publish LinkedIn Recap Carousel",
                "category": "Branding",
                "points": 8,
                "description": "Turn this week's live session insights into a crisp LinkedIn post tagging InteractUp.",
                "status": "Open",
                "claimed_by": [],
            },
        ],
        "appreciation_logs": [
            {
                "id": "LOG-1",
                "member_id": "NCC-001",
                "member_name": "Rohan Kulkarni",
                "type": "appreciation",
                "points": 15,
                "reason": "Closed New Delhi University Immersion partner brief ahead of deadline.",
                "created_at": "2026-12-16T12:00:00Z",
                "revoked": False,
            },
            {
                "id": "LOG-2",
                "member_id": "NCC-002",
                "member_name": "Meera Nair",
                "type": "demerit",
                "points": 2,
                "reason": "Unannounced tracker delay during Bengaluru mixer week (2x tier).",
                "created_at": "2026-12-12T09:15:00Z",
                "revoked": False,
            },
            {
                "id": "LOG-3",
                "member_id": "NCC-004",
                "member_name": "Siddharth Rao",
                "type": "warning",
                "points": 0,
                "reason": "Advisory: share delegate agenda 48h prior to monthly global meet.",
                "created_at": "2026-12-11T17:45:00Z",
                "revoked": False,
            },
        ],
        "peer_reviews": [],
        "offer_letter_requests": [],
        "vault_thresholds": {
            "offer_letter": 15,
            "tenure_certificate": 35,
            "lor": 55,
            "alum_guild": 70,
            "board_share": 100,
            "community_fund": 45,
        },
        "collaborations": [],
    }


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------


class ArenaChallengeRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    challenger_name: str = Field(..., min_length=2, max_length=120)
    challenger_email: EmailStr
    block_id: str = Field(..., min_length=1, max_length=40)
    format: str = Field(..., min_length=2, max_length=80)
    note: str | None = Field(default=None, max_length=400)


class CoFounderMatchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    idea_title: str = Field(..., min_length=2, max_length=120)
    idea_summary: str = Field(..., min_length=10, max_length=800)
    skills_have: str = Field(..., min_length=2, max_length=160)
    skills_needed: str = Field(..., min_length=2, max_length=200)
    stage: str = Field(default="Idea Validation", max_length=60)


class MindNutrientsApplyRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    college: str = Field(..., min_length=2, max_length=160)
    domain: str = Field(..., min_length=2, max_length=120)
    teach_topic: str = Field(..., min_length=4, max_length=240)
    why_join: str | None = Field(default=None, max_length=600)


class ImmersionProposalRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    institution: str = Field(..., min_length=2, max_length=160)
    contact_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)
    days: int = Field(..., ge=2, le=7)
    students: int = Field(..., ge=20, le=500)
    tier: Literal["standard", "deluxe", "executive"] = "standard"
    notes: str | None = Field(default=None, max_length=800)


class CommitteeMemberCreateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=2, max_length=120)
    role: str = Field(..., min_length=2, max_length=100)
    tenure: str = Field(default="2025–2026", min_length=2, max_length=40)
    campus: str = Field(..., min_length=2, max_length=120)
    department: str = Field(default="Core Operations", max_length=100)
    bio: str | None = Field(default="", max_length=400)
    photo_url: str | None = Field(default="", max_length=300)


class CommitteeMemberUpdateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    role: str | None = Field(default=None, max_length=100)
    tenure: str | None = Field(default=None, max_length=40)
    campus: str | None = Field(default=None, max_length=120)
    photo_url: str | None = Field(default=None, max_length=300)
    appreciation_points: int | None = Field(default=None, ge=0, le=10000)
    demerit_points: int | None = Field(default=None, ge=0, le=1000)


class CommitteePointsRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    member_id: str = Field(..., min_length=1, max_length=40)
    type: Literal["appreciation", "demerit", "warning"]
    points: int = Field(default=0, ge=0, le=500)
    reason: str = Field(..., min_length=3, max_length=400)


class CommitteeTaskCreateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(..., min_length=3, max_length=140)
    category: str = Field(default="Operations", max_length=60)
    points: int = Field(..., ge=1, le=200)
    description: str = Field(..., min_length=5, max_length=400)


class CommitteeTaskClaimRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    member_name: str = Field(..., min_length=2, max_length=120)


class PeerReviewRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    reviewer_name: str = Field(..., min_length=2, max_length=120)
    teammate_name: str = Field(..., min_length=2, max_length=120)
    rating: int = Field(..., ge=1, le=5)
    feedback: str = Field(..., min_length=5, max_length=800)


class OfferLetterRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    member_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    tenure: str = Field(default="2025–2026", max_length=40)


class VaultThresholdsUpdate(BaseModel):
    offer_letter: int = Field(..., ge=0, le=1000)
    tenure_certificate: int = Field(..., ge=0, le=1000)
    lor: int = Field(..., ge=0, le=1000)
    alum_guild: int = Field(..., ge=0, le=1000)
    board_share: int = Field(..., ge=0, le=1000)
    community_fund: int = Field(..., ge=0, le=1000)


class CreateCompetitionRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(..., min_length=3, max_length=140)
    category: str = Field(..., min_length=2, max_length=80)
    prize_pool: str = Field(..., min_length=2, max_length=40)
    deadline: str = Field(..., min_length=4, max_length=30)
    mode: str = Field(default="Virtual · Pan-India", max_length=80)
    team_size: str = Field(default="Solo / Duo", max_length=40)
    summary: str = Field(..., min_length=10, max_length=500)


class CollaborationInquiryRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    inquiry_type: Literal["volunteering", "college_chapter", "corporate", "university"]
    organization: str = Field(..., min_length=2, max_length=160)
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)
    message: str | None = Field(default=None, max_length=800)


def ensure_ecosystem_defaults(store: Any) -> None:
    defaults = ecosystem_defaults()
    with store._lock:
        changed = False
        for key, value in defaults.items():
            if key not in store._data:
                store._data[key] = value
                changed = True
        if changed:
            store._persist_locked()


def register_ecosystem_routes(app: FastAPI, store: Any) -> None:
    ensure_ecosystem_defaults(store)
    router = APIRouter(tags=["InteractUp Ecosystem"])

    # ---- Certificates ----
    @router.get("/api/certificates/{cert_id}")
    def verify_certificate(cert_id: str) -> dict[str, Any]:
        needle = cert_id.strip().upper()
        with store._lock:
            cert = next(
                (c for c in store._data["certificates"] if c["certificate_id"].upper() == needle),
                None,
            )
        if not cert:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Certificate ID '{cert_id}' not found. Try IU-CERT-2026-001, IU-CERT-2026-002, or IU-CERT-2026-003.",
            )
        return {"verified": True, "certificate": cert}

    # ---- Streak Arena ----
    @router.get("/api/arena")
    def get_arena() -> dict[str, Any]:
        with store._lock:
            blocks = [dict(b) for b in store._data["arena_blocks"]]
            captures = list(store._data["arena_captures"])
            challenges = list(store._data["arena_challenges"])
        counts: dict[str, int] = {}
        streaks: dict[str, int] = {}
        for b in blocks:
            owner = b["owner"]
            if owner == "Unclaimed":
                continue
            counts[owner] = counts.get(owner, 0) + 1
            streaks[owner] = max(streaks.get(owner, 0), int(b["streak"]))
        leaderboard = sorted(
            [
                {"player": name, "blocks": cnt, "streak": streaks.get(name, 0)}
                for name, cnt in counts.items()
            ],
            key=lambda x: (x["blocks"], x["streak"]),
            reverse=True,
        )
        return {
            "blocks": blocks,
            "leaderboard": leaderboard,
            "recent_captures": captures[-8:][::-1],
            "challenges": challenges[-10:][::-1],
        }

    @router.post("/api/arena/challenges", status_code=status.HTTP_201_CREATED)
    def create_arena_challenge(
        payload: ArenaChallengeRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        with store._lock:
            block = next(
                (b for b in store._data["arena_blocks"] if b["id"] == payload.block_id),
                None,
            )
            if not block:
                raise HTTPException(status_code=404, detail=f"Block '{payload.block_id}' not found.")
            record = {
                "challenge_id": f"CHL-{uuid.uuid4().hex[:6].upper()}",
                "block_id": block["id"],
                "block_name": block["name"],
                "defender": block["owner"],
                "challenger_name": payload.challenger_name,
                "challenger_email": str(payload.challenger_email).lower(),
                "format": payload.format,
                "note": payload.note or "",
                "status": "Pending Admin Scheduling",
                "created_at": _utc_now_iso(),
            }
            store._data["arena_challenges"].append(record)
            store._persist_locked()
        return {"status": "submitted", "message": f"1v1 challenge sent for {block['name']}.", "challenge": record}

    # ---- Startup Launchpad: Co-Founder Matching ----
    @router.get("/api/cofounder-matches")
    def list_cofounder_matches() -> dict[str, Any]:
        with store._lock:
            items = list(store._data["cofounder_matches"])[::-1]
        return {"matches": items, "total": len(items)}

    @router.post("/api/cofounder-matches", status_code=status.HTTP_201_CREATED)
    def submit_cofounder_match(
        payload: CoFounderMatchRequest,
        current_user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        record = {
            "match_id": f"CFM-{uuid.uuid4().hex[:6].upper()}",
            "name": payload.name,
            "email": str(payload.email).lower(),
            "idea_title": payload.idea_title,
            "idea_summary": payload.idea_summary,
            "skills_have": payload.skills_have,
            "skills_needed": payload.skills_needed,
            "stage": payload.stage,
            "created_at": _utc_now_iso(),
        }
        with store._lock:
            store._data["cofounder_matches"].append(record)
            store._persist_locked()
        try:
            with SessionLocal() as db:
                db.add(
                    CoFounderListing(
                        match_id=record["match_id"],
                        user_id=current_user.id,
                        name=record["name"],
                        email=current_user.email.lower(),
                        idea_title=record["idea_title"],
                        idea_summary=record["idea_summary"],
                        skills_have=record["skills_have"],
                        skills_needed=record["skills_needed"],
                        stage=record["stage"],
                        status="Live",
                    )
                )
                db.commit()
        except Exception as exc:
            eco_logger.warning("Could not persist co-founder listing to Neon (%s)", type(exc).__name__)
        return {"status": "matched", "message": "Startup brief published to the Co-Founder Matching board.", "match": record}

    # ---- Mind Nutrients ----
    @router.post("/api/mind-nutrients/apply", status_code=status.HTTP_201_CREATED)
    def apply_mind_nutrients(
        payload: MindNutrientsApplyRequest,
        current_user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        record = {
            "application_id": f"MN-{uuid.uuid4().hex[:6].upper()}",
            "name": payload.name,
            "email": str(payload.email).lower(),
            "college": payload.college,
            "domain": payload.domain,
            "teach_topic": payload.teach_topic,
            "why_join": payload.why_join or "",
            "status": "Shortlist Review",
            "created_at": _utc_now_iso(),
        }
        with store._lock:
            store._data["mind_nutrients_applications"].append(record)
            store._persist_locked()
        try:
            with SessionLocal() as db:
                db.add(
                    MindNutrientsApplication(
                        application_id=record["application_id"],
                        user_id=current_user.id,
                        name=record["name"],
                        email=current_user.email.lower(),
                        college=record["college"],
                        domain=record["domain"],
                        teach_topic=record["teach_topic"],
                        status="Shortlist Review",
                    )
                )
                db.commit()
        except Exception as exc:
            eco_logger.warning("Could not persist Mind Nutrients app to Neon (%s)", type(exc).__name__)
        return {
            "status": "received",
            "message": "Application logged for the next invite-only Mind Nutrients cohort (6–7 builders).",
            "application": record,
        }

    # ---- University Immersion Program ----
    @router.post("/api/immersion/proposal", status_code=status.HTTP_201_CREATED)
    def submit_immersion_proposal(
        payload: ImmersionProposalRequest,
        current_user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        rate_map = {"standard": 3000, "deluxe": 4200, "executive": 5600}
        per_day = rate_map[payload.tier]
        estimated_total = payload.days * payload.students * per_day
        record = {
            "proposal_id": f"IMM-{uuid.uuid4().hex[:6].upper()}",
            "institution": payload.institution,
            "contact_name": payload.contact_name,
            "email": str(payload.email).lower(),
            "phone": payload.phone or "",
            "days": payload.days,
            "students": payload.students,
            "tier": payload.tier,
            "estimated_total_inr": estimated_total,
            "notes": payload.notes or "",
            "created_at": _utc_now_iso(),
        }
        with store._lock:
            store._data["immersion_proposals"].append(record)
            store._persist_locked()
        try:
            with SessionLocal() as db:
                db.add(
                    ImmersionProposal(
                        proposal_id=record["proposal_id"],
                        user_id=current_user.id,
                        institution=record["institution"],
                        contact_name=record["contact_name"],
                        email=current_user.email.lower(),
                        days=record["days"],
                        students=record["students"],
                        tier=record["tier"],
                        estimated_total_inr=estimated_total,
                        status="Proposal Requested",
                    )
                )
                db.commit()
        except Exception as exc:
            eco_logger.warning("Could not persist immersion proposal to Neon (%s)", type(exc).__name__)
        return {
            "status": "received",
            "message": f"Proposal request saved for {payload.institution} (est. ₹{estimated_total:,.0f}).",
            "proposal": record,
        }

    # ---- National Core Committee, Vault & Admin ----
    @router.get("/api/committee")
    def get_committee() -> dict[str, Any]:
        with store._lock:
            members = sorted(
                [dict(m) for m in store._data["committee_members"]],
                key=lambda x: x["appreciation_points"],
                reverse=True,
            )
            tasks = [dict(t) for t in store._data["appreciation_tasks"]]
            logs = list(store._data["appreciation_logs"])[::-1]
            thresholds = dict(store._data["vault_thresholds"])
        tenures = sorted({m["tenure"] for m in members}, reverse=True)
        return {
            "members": members,
            "tenures": tenures,
            "tasks": tasks,
            "logs": logs,
            "vault_thresholds": thresholds,
        }

    @router.post("/api/committee/members", status_code=status.HTTP_201_CREATED)
    def add_committee_member(
        payload: CommitteeMemberCreateRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        member = {
            "id": f"NCC-{uuid.uuid4().hex[:4].upper()}",
            "name": payload.name,
            "role": payload.role,
            "tenure": payload.tenure,
            "campus": payload.campus,
            "department": payload.department,
            "appreciation_points": 0,
            "demerit_points": 0,
            "warnings": 0,
            "bio": payload.bio or "",
            "photo_url": payload.photo_url or "",
            "linkedin_url": "https://www.linkedin.com/company/interactup/",
        }
        with store._lock:
            store._data["committee_members"].append(member)
            store._persist_locked()
        return {"status": "created", "member": member}

    @router.patch("/api/committee/members/{member_id}")
    def update_committee_member(
        member_id: str,
        payload: CommitteeMemberUpdateRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        with store._lock:
            member = next((m for m in store._data["committee_members"] if m["id"] == member_id), None)
            if not member:
                raise HTTPException(status_code=404, detail="Committee member not found.")
            if payload.role is not None:
                member["role"] = payload.role
            if payload.tenure is not None:
                member["tenure"] = payload.tenure
            if payload.campus is not None:
                member["campus"] = payload.campus
            if payload.photo_url is not None:
                member["photo_url"] = payload.photo_url
            if payload.appreciation_points is not None:
                member["appreciation_points"] = payload.appreciation_points
            if payload.demerit_points is not None:
                member["demerit_points"] = payload.demerit_points
            store._persist_locked()
            updated = dict(member)
        return {"status": "updated", "member": updated}

    @router.post("/api/committee/points", status_code=status.HTTP_201_CREATED)
    def issue_points_or_warning(
        payload: CommitteePointsRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        with store._lock:
            member = next((m for m in store._data["committee_members"] if m["id"] == payload.member_id), None)
            if not member:
                raise HTTPException(status_code=404, detail="Committee member not found.")
            if payload.type == "appreciation":
                member["appreciation_points"] += payload.points
            elif payload.type == "demerit":
                # Independent demerit tracking — does NOT deduct from appreciation_points!
                member["demerit_points"] += payload.points
            else:
                member["warnings"] += 1
            log = {
                "id": f"LOG-{uuid.uuid4().hex[:6].upper()}",
                "member_id": member["id"],
                "member_name": member["name"],
                "type": payload.type,
                "points": payload.points if payload.type != "warning" else 0,
                "reason": payload.reason,
                "created_at": _utc_now_iso(),
                "revoked": False,
            }
            store._data["appreciation_logs"].append(log)
            store._persist_locked()
            updated_member = dict(member)
        return {"status": "recorded", "log": log, "member": updated_member}

    @router.post("/api/committee/logs/{log_id}/revoke")
    def revoke_log(
        log_id: str,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        with store._lock:
            log = next((l for l in store._data["appreciation_logs"] if l["id"] == log_id), None)
            if not log:
                raise HTTPException(status_code=404, detail="Log entry not found.")
            if log.get("revoked"):
                return {"status": "already_revoked", "log": log}
            log["revoked"] = True
            member = next((m for m in store._data["committee_members"] if m["id"] == log["member_id"]), None)
            if member:
                if log["type"] == "appreciation":
                    member["appreciation_points"] = max(0, member["appreciation_points"] - int(log["points"]))
                elif log["type"] == "demerit":
                    member["demerit_points"] = max(0, member["demerit_points"] - int(log["points"]))
                elif log["type"] == "warning":
                    member["warnings"] = max(0, member["warnings"] - 1)
            store._persist_locked()
        return {"status": "revoked", "log": log}

    @router.post("/api/committee/tasks", status_code=status.HTTP_201_CREATED)
    def create_task(
        payload: CommitteeTaskCreateRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        task = {
            "id": f"TSK-{uuid.uuid4().hex[:5].upper()}",
            "title": payload.title,
            "category": payload.category,
            "points": payload.points,
            "description": payload.description,
            "status": "Open",
            "claimed_by": [],
        }
        with store._lock:
            store._data["appreciation_tasks"].append(task)
            store._persist_locked()
        return {"status": "created", "task": task}

    @router.post("/api/committee/tasks/{task_id}/claim")
    def claim_task(
        task_id: str,
        payload: CommitteeTaskClaimRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        with store._lock:
            task = next((t for t in store._data["appreciation_tasks"] if t["id"] == task_id), None)
            if not task:
                raise HTTPException(status_code=404, detail="Task not found.")
            if payload.member_name not in task["claimed_by"]:
                task["claimed_by"].append(payload.member_name)
                store._persist_locked()
            updated = dict(task)
        return {"status": "claimed", "task": updated}

    @router.post("/api/committee/reviews", status_code=status.HTTP_201_CREATED)
    def submit_peer_review(
        payload: PeerReviewRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        review = {
            "id": f"REV-{uuid.uuid4().hex[:6].upper()}",
            "reviewer_name": payload.reviewer_name,
            "teammate_name": payload.teammate_name,
            "rating": payload.rating,
            "feedback": payload.feedback,
            "created_at": _utc_now_iso(),
        }
        with store._lock:
            store._data["peer_reviews"].append(review)
            store._persist_locked()
        return {"status": "submitted", "message": "Confidential peer review recorded for Master Admin.", "review": review}

    @router.get("/api/committee/reviews")
    def list_peer_reviews() -> dict[str, Any]:
        with store._lock:
            items = list(store._data["peer_reviews"])[::-1]
        return {"reviews": items, "total": len(items)}

    @router.post("/api/committee/offer-letters", status_code=status.HTTP_201_CREATED)
    def request_offer_letter(
        payload: OfferLetterRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        req = {
            "request_id": f"OFR-{uuid.uuid4().hex[:6].upper()}",
            "member_name": payload.member_name,
            "email": str(payload.email).lower(),
            "tenure": payload.tenure,
            "status": "Pending Dispatch",
            "created_at": _utc_now_iso(),
        }
        with store._lock:
            store._data["offer_letter_requests"].append(req)
            store._persist_locked()
        return {"status": "received", "message": "Offer letter request sent to the Admin Executive Console.", "request": req}

    @router.get("/api/committee/offer-letters")
    def list_offer_letters() -> dict[str, Any]:
        with store._lock:
            items = list(store._data["offer_letter_requests"])[::-1]
        return {"requests": items, "total": len(items)}

    @router.patch("/api/committee/vault-thresholds")
    def update_vault_thresholds(
        payload: VaultThresholdsUpdate,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        with store._lock:
            store._data["vault_thresholds"] = payload.model_dump()
            store._persist_locked()
            thresholds = dict(store._data["vault_thresholds"])
        return {"status": "updated", "vault_thresholds": thresholds}

    # ---- Admin: Create Live Competition ----
    @router.post("/api/events", status_code=status.HTTP_201_CREATED)
    def create_competition(
        payload: CreateCompetitionRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        slug = "-".join(payload.title.lower().split())[:40]
        event_id = f"{slug}-{uuid.uuid4().hex[:4]}"
        digits = "".join(ch for ch in payload.prize_pool if ch.isdigit())
        event = {
            "id": event_id,
            "title": payload.title,
            "category": payload.category,
            "prize_pool": payload.prize_pool,
            "prize_pool_inr": int(digits) if digits else 0,
            "tags": [payload.category, "Live"],
            "deadline": payload.deadline,
            "participant_count": 0,
            "team_size": payload.team_size,
            "mode": payload.mode,
            "tracks": ["Open Track", "Leadership Track"],
            "summary": payload.summary,
        }
        with store._lock:
            store._data["events"].append(event)
            store._persist_locked()
        return {"status": "created", "event": event}

    # ---- Centralized Collaborations & Volunteering ----
    @router.post("/api/collaborations", status_code=status.HTTP_201_CREATED)
    def submit_collaboration(
        payload: CollaborationInquiryRequest,
        _user: User = Depends(get_current_user),
    ) -> dict[str, Any]:
        record = {
            "inquiry_id": f"COL-{uuid.uuid4().hex[:6].upper()}",
            "inquiry_type": payload.inquiry_type,
            "organization": payload.organization,
            "name": payload.name,
            "email": str(payload.email).lower(),
            "phone": payload.phone or "",
            "message": payload.message or "",
            "created_at": _utc_now_iso(),
        }
        with store._lock:
            store._data["collaborations"].append(record)
            store._persist_locked()
        return {
            "status": "received",
            "message": "Collaboration inquiry saved. Our National Core Committee will connect soon.",
            "inquiry": record,
        }

    app.include_router(router)
