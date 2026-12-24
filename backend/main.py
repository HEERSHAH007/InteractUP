from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import threading
import uuid
from collections import Counter
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from auth_routes import auth_router, get_current_user
from database import SessionLocal, init_db, verify_db_connection
from models import ProjectApplication, Registration, SpeakerBoothSession, User
from profile_routes import profile_router

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data.json"
load_dotenv(BASE_DIR / ".env")
logger = logging.getLogger("interactup.backend")

FILLER_WORDS = ("um", "uh", "like", "basically", "actually", "so", "literally")
FILLER_SET = set(FILLER_WORDS)
WORD_PATTERN = re.compile(r"\b[a-zA-Z]+(?:'[a-zA-Z]+)?\b")


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _default_data() -> dict[str, Any]:
    return {
        "events": [
            {
                "id": "nexus-national-hackathon",
                "title": "Nexus National Hackathon",
                "category": "Tech & Product",
                "prize_pool": "₹5,00,000",
                "prize_pool_inr": 500000,
                "tags": ["AI/ML", "Full-Stack", "3D Web", "FinTech"],
                "deadline": "2027-01-20",
                "participant_count": 428,
                "team_size": "2-4 members",
                "mode": "Hybrid Finals · New Delhi",
                "tracks": [
                    "Applied AI Agents",
                    "Interactive 3D Commerce",
                    "EdTech & Campus OS",
                    "Climate & Civic Tech",
                ],
                "summary": (
                    "36-hour flagship national build sprint pairing student engineering "
                    "teams with industry mentors to ship production-ready prototypes."
                ),
            },
            {
                "id": "impromptu-debates-league",
                "title": "Impromptu Debates League",
                "category": "Public Speaking",
                "prize_pool": "₹1,50,000",
                "prize_pool_inr": 150000,
                "tags": ["Parliamentary", "On-the-Spot", "Policy", "Rhetoric"],
                "deadline": "2027-01-14",
                "participant_count": 264,
                "team_size": "Solo / Duo",
                "mode": "Live Rounds · Pan-India",
                "tracks": [
                    "Tech & Governance",
                    "Markets & Macroeconomics",
                    "Culture & Media",
                ],
                "summary": (
                    "Rapid-fire extemporaneous debate circuit testing clarity of thought, "
                    "rebuttal agility, and stage command under tight clocks."
                ),
            },
            {
                "id": "national-case-league",
                "title": "National Case League",
                "category": "Strategy & Consulting",
                "prize_pool": "₹3,00,000",
                "prize_pool_inr": 300000,
                "tags": ["Strategy", "GTM", "Unit Economics", "Boardroom"],
                "deadline": "2027-01-18",
                "participant_count": 352,
                "team_size": "2-3 members",
                "mode": "Virtual + Grand Jury",
                "tracks": [
                    "Consumer Brand Turnaround",
                    "SaaS Pricing & Expansion",
                    "EV Supply Chain",
                ],
                "summary": (
                    "Solve real corporate briefs judged by consulting partners and founders, "
                    "culminating in a live 12-minute executive pitch."
                ),
            },
            {
                "id": "mock-press-championship",
                "title": "Mock Press Championship",
                "category": "Media & Communication",
                "prize_pool": "₹1,25,000",
                "prize_pool_inr": 125000,
                "tags": ["Crisis PR", "Journalism", "Q&A", "Executive Poise"],
                "deadline": "2027-01-25",
                "participant_count": 197,
                "team_size": "Solo",
                "mode": "Live Press Room",
                "tracks": [
                    "Startup Crisis Response",
                    "Public Policy Briefing",
                    "Product Launch Keynote",
                ],
                "summary": (
                    "Step into a simulated national press briefing where sharp questioning "
                    "tests composure, framing, and evidence-backed communication."
                ),
            },
        ],
        "projects": [
            {
                "id": "retail-brand-mystery-audit",
                "title": "Retail Brand Mystery Audit",
                "partner": "Leading Apparel & Lifestyle Network",
                "stipend": "₹12,000 – ₹18,000",
                "stipend_type": "Per Assignment Cycle",
                "tags": ["Field Ops", "CX Audit", "Retail", "Reporting"],
                "status": "Open",
                "applicant_count": 143,
                "duration": "3 weeks",
                "location": "Metro & Tier-1 Cities",
                "summary": (
                    "Evaluate store experience, staff responsiveness, visual merchandising, "
                    "and checkout friction across flagship retail outlets."
                ),
            },
            {
                "id": "campus-ambassador-activation",
                "title": "Campus Ambassador Activation",
                "partner": "Consumer Tech & FinTech Brands",
                "stipend": "₹10,000 + Performance Bonus",
                "stipend_type": "Monthly Stipend",
                "tags": ["Growth", "Community", "Events", "Marketing"],
                "status": "Open",
                "applicant_count": 318,
                "duration": "6 weeks",
                "location": "Pan-India Campuses",
                "summary": (
                    "Lead high-energy product launches, demo booths, and student referral "
                    "sprints on your campus with measurable acquisition KPIs."
                ),
            },
            {
                "id": "corporate-fixed-asset-audit",
                "title": "Corporate Fixed Asset Audit",
                "partner": "Enterprise Operations & Advisory Group",
                "stipend": "₹15,000 – ₹22,000",
                "stipend_type": "Project Stipend",
                "tags": ["Audit", "Finance", "Verification", "Excel"],
                "status": "Filling Fast",
                "applicant_count": 89,
                "duration": "4 weeks",
                "location": "Delhi NCR, Mumbai, Bengaluru, Pune",
                "summary": (
                    "Conduct structured physical verification, tagging reconciliation, and "
                    "discrepancy reporting for enterprise fixed asset registers."
                ),
            },
            {
                "id": "consumer-behavior-market-research",
                "title": "Consumer Behavior Market Research",
                "partner": "D2C & FMCG Insights Practice",
                "stipend": "₹14,000 – ₹20,000",
                "stipend_type": "Project Stipend",
                "tags": ["Research", "Surveys", "Analytics", "Insights"],
                "status": "Open",
                "applicant_count": 176,
                "duration": "4 weeks",
                "location": "Hybrid · Pan-India",
                "summary": (
                    "Design student-segment surveys, run qualitative intercept interviews, "
                    "and synthesize pricing and purchase-intent insights."
                ),
            },
        ],
        "campuses": [
            {
                "id": "delhi-ncr",
                "name": "Delhi NCR",
                "region": "North",
                "chapter_count": 34,
                "coordinates": {"lat": 28.6139, "lng": 77.2090},
                "featured_institutions": ["SRCC", "DTU", "NSUT", "Ashoka University"],
                "active_drives": 12,
                "hub_lead_status": "Active HQ",
            },
            {
                "id": "mumbai",
                "name": "Mumbai",
                "region": "West",
                "chapter_count": 28,
                "coordinates": {"lat": 19.0760, "lng": 72.8777},
                "featured_institutions": ["IIT Bombay", "NMIMS", "St. Xavier's", "VJTI"],
                "active_drives": 9,
                "hub_lead_status": "Active Hub",
            },
            {
                "id": "bengaluru",
                "name": "Bengaluru",
                "region": "South",
                "chapter_count": 31,
                "coordinates": {"lat": 12.9716, "lng": 77.5946},
                "featured_institutions": ["RVCE", "PES University", "BMSCE", "Christ University"],
                "active_drives": 14,
                "hub_lead_status": "Active Hub",
            },
            {
                "id": "pune",
                "name": "Pune",
                "region": "West",
                "chapter_count": 21,
                "coordinates": {"lat": 18.5204, "lng": 73.8567},
                "featured_institutions": ["COEP", "Symbiosis (SIBM)", "PICT", "MIT-WPU"],
                "active_drives": 7,
                "hub_lead_status": "Active Hub",
            },
            {
                "id": "anand-vadodara",
                "name": "Anand / Vadodara",
                "region": "West",
                "chapter_count": 16,
                "coordinates": {"lat": 22.3072, "lng": 73.1812},
                "featured_institutions": ["MSU Baroda", "BVM Engineering", "IRMA", "Parul University"],
                "active_drives": 6,
                "hub_lead_status": "Growing Hub",
            },
        ],
        "registrations": [],
        "project_applications": [],
        "campus_inquiries": [],
    }


class JSONDataStore:
    """Thread-safe in-memory store persisted atomically to data.json."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self._lock = threading.RLock()
        self._data: dict[str, Any] = {}
        self.load()

    def load(self) -> None:
        with self._lock:
            defaults = _default_data()
            if not self.path.exists():
                self._data = defaults
                self._persist_locked()
                return

            raw = json.loads(self.path.read_text(encoding="utf-8"))
            if not isinstance(raw, dict):
                self._data = defaults
                self._persist_locked()
                return

            changed = False
            for key, value in defaults.items():
                if key not in raw:
                    raw[key] = value
                    changed = True

            self._data = raw
            if changed:
                self._persist_locked()

    def _persist_locked(self) -> None:
        tmp_path = self.path.with_suffix(".json.tmp")
        tmp_path.write_text(
            json.dumps(self._data, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        os.replace(tmp_path, self.path)

    def get_events(self) -> list[dict[str, Any]]:
        with self._lock:
            return [dict(item) for item in self._data["events"]]

    def register_for_event(
        self,
        *,
        event_id: str,
        name: str,
        email: str,
        college: str,
        track: str,
    ) -> dict[str, Any]:
        with self._lock:
            event = next((e for e in self._data["events"] if e["id"] == event_id), None)
            if event is None:
                raise KeyError(f"Event '{event_id}' not found")

            normalized_email = email.lower()
            already_exists = any(
                r["event_id"] == event_id and r["email"].lower() == normalized_email
                for r in self._data["registrations"]
            )
            if already_exists:
                raise ValueError(f"{email} is already registered for {event['title']}")

            registration = {
                "registration_id": f"IU-{uuid.uuid4().hex[:8].upper()}",
                "event_id": event_id,
                "event_title": event["title"],
                "name": name,
                "email": normalized_email,
                "college": college,
                "track": track,
                "created_at": _utc_now_iso(),
            }
            self._data["registrations"].append(registration)
            event["participant_count"] = int(event["participant_count"]) + 1
            self._persist_locked()

            return {
                "status": "confirmed",
                "message": f"Registration confirmed for {event['title']}.",
                "registration": registration,
                "participant_count": event["participant_count"],
            }

    def get_projects(self) -> list[dict[str, Any]]:
        with self._lock:
            return [dict(item) for item in self._data["projects"]]

    def apply_for_project(
        self,
        *,
        project_id: str,
        name: str,
        email: str,
        college: str,
        year_of_study: str | None = None,
        experience: str | None = None,
        portfolio_url: str | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            project = next((p for p in self._data["projects"] if p["id"] == project_id), None)
            if project is None:
                raise KeyError(f"Project '{project_id}' not found")

            normalized_email = email.lower()
            already_exists = any(
                a["project_id"] == project_id and a["email"].lower() == normalized_email
                for a in self._data["project_applications"]
            )
            if already_exists:
                raise ValueError(f"{email} has already applied for {project['title']}")

            application = {
                "application_id": f"PRJ-{uuid.uuid4().hex[:8].upper()}",
                "project_id": project_id,
                "project_title": project["title"],
                "name": name,
                "email": normalized_email,
                "college": college,
                "year_of_study": year_of_study or "",
                "experience": experience or "",
                "portfolio_url": portfolio_url or "",
                "created_at": _utc_now_iso(),
            }
            self._data["project_applications"].append(application)
            project["applicant_count"] = int(project["applicant_count"]) + 1
            self._persist_locked()

            return {
                "status": "submitted",
                "message": f"Application submitted for {project['title']}.",
                "application": application,
                "applicant_count": project["applicant_count"],
            }

    def get_campuses(self) -> list[dict[str, Any]]:
        with self._lock:
            return [dict(item) for item in self._data["campuses"]]

    def submit_campus_inquiry(
        self,
        *,
        campus_id: str | None,
        city: str | None,
        institution: str,
        name: str,
        email: str,
        phone: str | None,
        message: str | None,
    ) -> dict[str, Any]:
        with self._lock:
            matched_campus = None
            if campus_id:
                matched_campus = next(
                    (c for c in self._data["campuses"] if c["id"] == campus_id),
                    None,
                )
                if matched_campus is None:
                    raise KeyError(f"Campus hub '{campus_id}' not found")

            inquiry = {
                "inquiry_id": f"CMP-{uuid.uuid4().hex[:8].upper()}",
                "campus_id": matched_campus["id"] if matched_campus else None,
                "campus_name": matched_campus["name"] if matched_campus else None,
                "city": city or (matched_campus["name"] if matched_campus else ""),
                "institution": institution,
                "name": name,
                "email": email.lower(),
                "phone": phone or "",
                "message": message or "",
                "created_at": _utc_now_iso(),
            }
            self._data["campus_inquiries"].append(inquiry)
            self._persist_locked()

            target = matched_campus["name"] if matched_campus else (city or institution)
            return {
                "status": "received",
                "message": f"Chapter inquiry received for {target}. Our regional team will reach out shortly.",
                "inquiry": inquiry,
            }


store = JSONDataStore(DATA_FILE)


# ---------------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------------


class Coordinates(BaseModel):
    lat: float
    lng: float


class HealthResponse(BaseModel):
    status: Literal["ok"]


class EventItem(BaseModel):
    id: str
    title: str
    category: str
    prize_pool: str
    prize_pool_inr: int
    tags: list[str]
    deadline: str
    participant_count: int
    team_size: str
    mode: str
    tracks: list[str]
    summary: str


class EventsResponse(BaseModel):
    events: list[EventItem]
    total: int


class RegistrationRequest(BaseModel):
    event_id: str = Field(..., min_length=1, max_length=100)
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    college: str = Field(..., min_length=2, max_length=160)
    track: str = Field(..., min_length=2, max_length=120)

    @field_validator("event_id", "name", "college", "track")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned


class RegistrationRecord(BaseModel):
    registration_id: str
    event_id: str
    event_title: str
    name: str
    email: EmailStr
    college: str
    track: str
    created_at: str


class RegistrationResponse(BaseModel):
    status: Literal["confirmed"]
    message: str
    registration: RegistrationRecord
    participant_count: int


class ProjectItem(BaseModel):
    id: str
    title: str
    partner: str
    stipend: str
    stipend_type: str
    tags: list[str]
    status: str
    applicant_count: int
    duration: str
    location: str
    summary: str


class ProjectsResponse(BaseModel):
    projects: list[ProjectItem]
    total: int


class ProjectApplicationRequest(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=100)
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    college: str = Field(..., min_length=2, max_length=160)
    year_of_study: str | None = Field(default=None, max_length=60)
    experience: str | None = Field(default=None, max_length=1000)
    portfolio_url: str | None = Field(default=None, max_length=300)

    @field_validator("project_id", "name", "college")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned


class ProjectApplicationRecord(BaseModel):
    application_id: str
    project_id: str
    project_title: str
    name: str
    email: EmailStr
    college: str
    year_of_study: str
    experience: str
    portfolio_url: str
    created_at: str


class ProjectApplicationResponse(BaseModel):
    status: Literal["submitted"]
    message: str
    application: ProjectApplicationRecord
    applicant_count: int


class CampusItem(BaseModel):
    id: str
    name: str
    region: str
    chapter_count: int
    coordinates: Coordinates
    featured_institutions: list[str]
    active_drives: int
    hub_lead_status: str


class CampusesResponse(BaseModel):
    campuses: list[CampusItem]
    total: int


class CampusInquiryRequest(BaseModel):
    campus_id: str | None = Field(default=None, max_length=80)
    city: str | None = Field(default=None, max_length=100)
    institution: str = Field(..., min_length=2, max_length=160)
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)
    message: str | None = Field(default=None, max_length=1200)

    @field_validator("institution", "name")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned


class CampusInquiryRecord(BaseModel):
    inquiry_id: str
    campus_id: str | None
    campus_name: str | None
    city: str
    institution: str
    name: str
    email: EmailStr
    phone: str
    message: str
    created_at: str


class CampusInquiryResponse(BaseModel):
    status: Literal["received"]
    message: str
    inquiry: CampusInquiryRecord


class SpeakerAnalyzeRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    transcript: str = Field(..., min_length=1, max_length=10000)
    duration_seconds: float = Field(..., gt=0, le=3600)

    @field_validator("transcript")
    @classmethod
    def ensure_words(cls, value: str) -> str:
        if not WORD_PATTERN.findall(value):
            raise ValueError("Transcript must contain at least one spoken word.")
        return value


class FillerWordsSummary(BaseModel):
    count: int
    detected: list[str]
    breakdown: dict[str, int]


class SpeakerAnalyzeResponse(BaseModel):
    fluency_score: int = Field(..., ge=0, le=100)
    wpm: float
    word_count: int
    filler_words: FillerWordsSummary
    confidence_level: Literal["High", "Strong", "Building"]
    feedback: list[str]


# ---------------------------------------------------------------------------
# Speaker Booth Analyzer
# ---------------------------------------------------------------------------


def analyze_transcript(transcript: str, duration_seconds: float) -> SpeakerAnalyzeResponse:
    words = [w.lower() for w in WORD_PATTERN.findall(transcript)]
    word_count = len(words)
    wpm = round((word_count / duration_seconds) * 60.0, 1)

    filler_hits = [w for w in words if w in FILLER_SET]
    filler_counts = Counter(filler_hits)
    filler_total = sum(filler_counts.values())
    detected_sorted = [
        word for word, _ in sorted(filler_counts.items(), key=lambda item: (-item[1], item[0]))
    ]

    # Pace penalty: ideal range is 120–160 WPM.
    if wpm < 120:
        pace_penalty = min(35.0, (120.0 - wpm) * 0.5)
    elif wpm > 160:
        pace_penalty = min(35.0, (wpm - 160.0) * 0.5)
    else:
        pace_penalty = 0.0

    # Filler penalty scales with both filler ratio and absolute count.
    filler_pct = (filler_total / max(word_count, 1)) * 100.0
    filler_penalty = min(45.0, filler_pct * 3.0 + filler_total * 1.2)

    raw_score = 100.0 - pace_penalty - filler_penalty
    fluency_score = int(max(0, min(100, round(raw_score))))

    if fluency_score >= 80:
        confidence_level: Literal["High", "Strong", "Building"] = "High"
    elif fluency_score >= 60:
        confidence_level = "Strong"
    else:
        confidence_level = "Building"

    feedback: list[str] = []

    if wpm < 120:
        feedback.append(
            f"Your pace is {wpm:.0f} WPM (below the 120–160 WPM sweet spot). "
            "Trim pauses between clauses to build stronger momentum."
        )
    elif wpm > 160:
        feedback.append(
            f"Your pace is {wpm:.0f} WPM (above the 120–160 WPM sweet spot). "
            "Add a brief breath after key points so judges can absorb them."
        )
    else:
        feedback.append(
            f"Great pacing at {wpm:.0f} WPM — right inside the ideal 120–160 WPM range."
        )

    if filler_total == 0:
        feedback.append(
            "Zero filler words detected. Keep using clean silent pauses to emphasize takeaways."
        )
    else:
        top_fillers = ", ".join(f"'{w}'" for w in detected_sorted[:3])
        feedback.append(
            f"Detected {filler_total} filler word(s) ({top_fillers}). "
            "Pause silently for half a second instead of filling transitions."
        )

    if word_count < 25:
        feedback.append(
            "Record at least 25–40 words for a fuller rhythm and confidence read."
        )
    elif confidence_level == "High":
        feedback.append(
            "Open strong and close with one crisp headline sentence to lock in executive presence."
        )
    else:
        feedback.append(
            "Structure your answer as Point → Evidence → Takeaway to sound more decisive under pressure."
        )

    return SpeakerAnalyzeResponse(
        fluency_score=fluency_score,
        wpm=wpm,
        word_count=word_count,
        filler_words=FillerWordsSummary(
            count=filler_total,
            detected=detected_sorted,
            breakdown=dict(sorted(filler_counts.items())),
        ),
        confidence_level=confidence_level,
        feedback=feedback[:3],
    )


# ---------------------------------------------------------------------------
# FastAPI App
# ---------------------------------------------------------------------------


def _build_cors_origins() -> list[str]:
    origins: list[str] = []
    env_mode = os.getenv("ENVIRONMENT", "development").strip().lower()
    if env_mode != "production":
        origins.extend(["http://localhost:3000", "http://127.0.0.1:3000"])

    raw_frontend = os.getenv("FRONTEND_URL", "").strip()
    raw_extra = os.getenv("CORS_ORIGINS", "").strip()
    for candidate in f"{raw_frontend},{raw_extra}".split(","):
        cleaned = candidate.strip().rstrip("/")
        if cleaned and cleaned not in origins:
            origins.append(cleaned)

    # Always keep localhost fallback only if no explicit origin is set in non-prod
    if not origins and env_mode != "production":
        origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
    return origins


@asynccontextmanager
async def lifespan(_: FastAPI):
    store.load()
    if os.getenv("RUN_DB_INIT", "").strip().lower() == "true":
        init_db()
    else:
        verify_db_connection()
    yield


app = FastAPI(
    title="InteractUp API",
    description="Backend API for InteractUp (interactup.in) — national competitions, live industry projects, Pan-India campus hubs, and the AI Speaker Booth.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_build_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["System"])
@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def health_check() -> HealthResponse:
    return HealthResponse(status="ok")


@app.get("/api/events", response_model=EventsResponse, tags=["Competitions"])
def list_events() -> EventsResponse:
    events = store.get_events()
    return EventsResponse(events=events, total=len(events))


@app.post(
    "/api/register",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Competitions"],
)
def register_event(
    payload: RegistrationRequest,
    current_user: User = Depends(get_current_user),
) -> RegistrationResponse:
    try:
        result = store.register_for_event(
            event_id=payload.event_id,
            name=payload.name,
            email=str(payload.email),
            college=payload.college,
            track=payload.track,
        )
    except KeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    try:
        reg = result["registration"]
        with SessionLocal() as db:
            db.add(
                Registration(
                    registration_id=reg["registration_id"],
                    user_id=current_user.id,
                    event_id=reg["event_id"],
                    event_title=reg["event_title"],
                    name=reg["name"],
                    email=current_user.email.lower(),
                    college=reg["college"],
                    track=reg["track"],
                    status="Confirmed",
                )
            )
            db.commit()
    except Exception as exc:
        logger.warning("Could not persist registration to Neon (%s)", type(exc).__name__)

    return RegistrationResponse(**result)


@app.get("/api/projects", response_model=ProjectsResponse, tags=["Live Projects"])
def list_projects() -> ProjectsResponse:
    projects = store.get_projects()
    return ProjectsResponse(projects=projects, total=len(projects))


@app.post(
    "/api/projects/apply",
    response_model=ProjectApplicationResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Live Projects"],
)
def apply_project(
    payload: ProjectApplicationRequest,
    current_user: User = Depends(get_current_user),
) -> ProjectApplicationResponse:
    try:
        result = store.apply_for_project(
            project_id=payload.project_id,
            name=payload.name,
            email=str(payload.email),
            college=payload.college,
            year_of_study=payload.year_of_study,
            experience=payload.experience,
            portfolio_url=payload.portfolio_url,
        )
    except KeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    try:
        app_rec = result["application"]
        with SessionLocal() as db:
            db.add(
                ProjectApplication(
                    application_id=app_rec["application_id"],
                    user_id=current_user.id,
                    project_id=app_rec["project_id"],
                    project_title=app_rec["project_title"],
                    name=app_rec["name"],
                    email=current_user.email.lower(),
                    college=app_rec["college"],
                    year_of_study=app_rec.get("year_of_study", ""),
                    status="Submitted",
                )
            )
            db.commit()
    except Exception as exc:
        logger.warning("Could not persist project application to Neon (%s)", type(exc).__name__)

    return ProjectApplicationResponse(**result)


@app.get("/api/campuses", response_model=CampusesResponse, tags=["Campuses"])
def list_campuses() -> CampusesResponse:
    campuses = store.get_campuses()
    return CampusesResponse(campuses=campuses, total=len(campuses))


@app.post(
    "/api/campuses/inquiry",
    response_model=CampusInquiryResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Campuses"],
)
def create_campus_inquiry(
    payload: CampusInquiryRequest,
    _user: User = Depends(get_current_user),
) -> CampusInquiryResponse:
    try:
        result = store.submit_campus_inquiry(
            campus_id=payload.campus_id,
            city=payload.city,
            institution=payload.institution,
            name=payload.name,
            email=str(payload.email),
            phone=payload.phone,
            message=payload.message,
        )
    except KeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    return CampusInquiryResponse(**result)


@app.post(
    "/api/speaker-booth/analyze",
    response_model=SpeakerAnalyzeResponse,
    tags=["Speaker Booth"],
)
def analyze_speaker_booth(
    payload: SpeakerAnalyzeRequest,
    current_user: User = Depends(get_current_user),
) -> SpeakerAnalyzeResponse:
    result = analyze_transcript(
        transcript=payload.transcript,
        duration_seconds=payload.duration_seconds,
    )
    try:
        preview = payload.transcript.strip()
        if len(preview) > 220:
            preview = preview[:217].rstrip() + "..."
        with SessionLocal() as db:
            db.add(
                SpeakerBoothSession(
                    user_id=current_user.id,
                    email=current_user.email.lower(),
                    transcript_preview=preview,
                    duration_seconds=float(payload.duration_seconds),
                    word_count=int(result.word_count),
                    wpm=float(result.wpm),
                    filler_count=int(result.filler_words.count),
                    fluency_score=int(result.fluency_score),
                    confidence_level=str(result.confidence_level),
                    feedback_json=json.dumps(result.feedback),
                )
            )
            db.commit()
    except Exception as exc:
        logger.warning("Could not persist speaker session to Neon (%s)", type(exc).__name__)
    return result


# ---------------------------------------------------------------------------
# AI Voice Assistant Chat (FastAPI -> Gemini / OpenAI / Context Fallback)
# ---------------------------------------------------------------------------


class ChatHistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class AssistantChatRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(..., min_length=1, max_length=1500)
    history: list[ChatHistoryMessage] = Field(default_factory=list, max_length=12)


class AssistantChatResponse(BaseModel):
    reply: str
    provider: Literal["gemini", "openai", "fallback"]
    suggested_action: Literal["speaking", "celebrate", "thinking", "pointing", "intro_wave"] = "speaking"
    navigate_to: Literal["/", "/speak", "/compete", "/projects", "/campuses"] | None = None


def _build_system_prompt() -> str:
    events = store.get_events()
    projects = store.get_projects()
    campuses = store.get_campuses()
    event_summary = "; ".join(f"{e['title']} ({e['prize_pool']}, {e['participant_count']} joined)" for e in events)
    project_summary = "; ".join(f"{p['title']} ({p['stipend']}, {p['status']})" for p in projects)
    campus_summary = "; ".join(f"{c['name']} ({c['chapter_count']} chapters)" for c in campuses)
    return (
        "You are the friendly, energetic 20-year-old AI mascot host of InteractUp (interactup.in), "
        "India's live 3D student arena. Answer concisely in 1 to 3 short spoken-friendly sentences "
        "(no markdown, no bullet lists, plain text ready for text-to-speech). "
        f"Live events: {event_summary}. "
        f"Live paid projects: {project_summary}. "
        f"Campus hubs: {campus_summary}. "
        "The AI Speaker Booth scores WPM (ideal 120-160), filler words, fluency score, and confidence level."
    )


def _infer_route_and_action(
    message: str,
) -> tuple[
    Literal["speaking", "celebrate", "thinking", "pointing", "intro_wave"],
    Literal["/", "/speak", "/compete", "/projects", "/campuses"] | None,
]:
    low = message.lower()
    if any(k in low for k in ("win", "prize", "congrats", "awesome", "yay", "cheer", "celebrate")):
        return "celebrate", "/compete" if "prize" in low else None
    if any(k in low for k in ("wave", "hello", "hey ", "hi ", "hi!", "greet")) or low.strip() in {"hi", "hey", "hello"}:
        return "intro_wave", None
    if any(k in low for k in ("speak", "booth", "pitch", "fluency", "wpm", "filler", "debate")):
        return "speaking", "/speak"
    if any(k in low for k in ("hackathon", "compete", "event", "league", "nexus", "case", "press")):
        return "pointing", "/compete"
    if any(k in low for k in ("project", "stipend", "audit", "intern", "ambassador", "research")):
        return "pointing", "/projects"
    if any(k in low for k in ("campus", "chapter", "delhi", "mumbai", "bengaluru", "pune", "vadodara", "anand")):
        return "pointing", "/campuses"
    return "speaking", None


def _smart_fallback_reply(message: str) -> AssistantChatResponse:
    low = message.lower()
    action, route = _infer_route_and_action(message)
    events = store.get_events()
    projects = store.get_projects()
    campuses = store.get_campuses()

    if low.strip() in {"hi", "hello", "hey", "hi!", "hey!"} or "who are you" in low:
        return AssistantChatResponse(
            reply=(
                "Hey! I'm your InteractUp host. I can walk you through our four national "
                "competitions, live paid industry projects, Pan-India campus hubs, or the "
                "AI Speaker Booth. What would you like to explore first?"
            ),
            provider="fallback",
            suggested_action="intro_wave",
            navigate_to=None,
        )

    if route == "/compete" or any(k in low for k in ("hackathon", "prize", "event", "league", "compete")):
        top = events[0]
        return AssistantChatResponse(
            reply=(
                f"We have {len(events)} national competitions open with over ten lakh rupees in prizes! "
                f"Our flagship is {top['title']} with a {top['prize_pool']} pool and {top['participant_count']} students already joined."
            ),
            provider="fallback",
            suggested_action="celebrate" if "prize" in low else "pointing",
            navigate_to="/compete",
        )

    if route == "/projects" or any(k in low for k in ("project", "stipend", "paid", "audit", "ambassador")):
        names = ", ".join(p["title"] for p in projects[:2])
        return AssistantChatResponse(
            reply=(
                f"There are {len(projects)} live industry projects open right now, including {names}. "
                "Stipends range from ten thousand to twenty-two thousand rupees across field audits, activations, and market research."
            ),
            provider="fallback",
            suggested_action="pointing",
            navigate_to="/projects",
        )

    if route == "/campuses" or any(k in low for k in ("campus", "hub", "chapter", "city", "india")):
        total_chapters = sum(int(c["chapter_count"]) for c in campuses)
        hubs = ", ".join(c["name"] for c in campuses)
        return AssistantChatResponse(
            reply=(
                f"InteractUp connects {total_chapters} active chapters across five hubs: {hubs}. "
                "Head to Campuses to check active drives or launch a chapter at your college."
            ),
            provider="fallback",
            suggested_action="pointing",
            navigate_to="/campuses",
        )

    if route == "/speak" or any(k in low for k in ("speak", "booth", "pitch", "fluency", "wpm", "filler")):
        return AssistantChatResponse(
            reply=(
                "The AI Speaker Booth measures your speaking pace around the ideal 120 to 160 words per minute, "
                "catches filler words like um and basically, and gives instant fluency tips."
            ),
            provider="fallback",
            suggested_action="speaking",
            navigate_to="/speak",
        )

    return AssistantChatResponse(
        reply=(
            "You can ask me about the Nexus National Hackathon, paid live projects, "
            "Pan-India campus hubs, or pitch coaching in the AI Speaker Booth. "
            "Add a GEMINI_API_KEY or OPENAI_API_KEY in backend/.env anytime to enable live LLM answers!"
        ),
        provider="fallback",
        suggested_action=action,
        navigate_to=route,
    )


def _call_gemini_sync(api_key: str, system_prompt: str, payload: AssistantChatRequest) -> str:
    from google import genai

    configured = os.getenv("GEMINI_MODEL", "").strip()
    candidates = [configured] if configured else []
    for fallback_model in ("gemini-3.1-flash-lite", "gemini-3.5-flash-lite"):
        if fallback_model not in candidates:
            candidates.append(fallback_model)

    if payload.history:
        history_lines = [
            f"{'User' if msg.role == 'user' else 'Assistant'}: {msg.content}"
            for msg in payload.history[-6:]
        ]
        prompt_input = (
            "Recent conversation:\n"
            + "\n".join(history_lines)
            + f"\nUser: {payload.message}\nAssistant:"
        )
    else:
        prompt_input = payload.message

    client = genai.Client(api_key=api_key)
    last_exc: Exception | None = None
    for model in candidates:
        try:
            interaction = client.interactions.create(
                model=model,
                input=prompt_input,
                system_instruction=system_prompt,
                store=False,
                timeout=18.0,
            )
            text = (interaction.output_text or "").strip()
            if text:
                return text
        except Exception as exc:
            last_exc = exc
            logger.warning("Gemini model %s failed (%s)", model, type(exc).__name__)
    if last_exc is not None:
        raise last_exc
    raise RuntimeError("Gemini returned an empty response")


async def _call_gemini(api_key: str, system_prompt: str, payload: AssistantChatRequest) -> str:
    return await asyncio.to_thread(_call_gemini_sync, api_key, system_prompt, payload)


async def _call_openai(api_key: str, system_prompt: str, payload: AssistantChatRequest) -> str:
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
    messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for msg in payload.history[-6:]:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": payload.message})

    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    body = {"model": model, "messages": messages, "temperature": 0.7, "max_tokens": 180}
    async with httpx.AsyncClient(timeout=18.0) as client:
        resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=body)
        resp.raise_for_status()
        data = resp.json()
    return data["choices"][0]["message"]["content"].strip()


@app.post(
    "/api/assistant/chat",
    response_model=AssistantChatResponse,
    tags=["AI Assistant"],
)
async def assistant_chat(payload: AssistantChatRequest) -> AssistantChatResponse:
    system_prompt = _build_system_prompt()
    action, route = _infer_route_and_action(payload.message)

    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    if gemini_key:
        try:
            reply = await _call_gemini(gemini_key, system_prompt, payload)
            return AssistantChatResponse(
                reply=reply,
                provider="gemini",
                suggested_action=action,
                navigate_to=route,
            )
        except Exception as exc:
            logger.warning("Gemini assistant call failed (%s); falling back.", type(exc).__name__)

    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    if openai_key:
        try:
            reply = await _call_openai(openai_key, system_prompt, payload)
            return AssistantChatResponse(
                reply=reply,
                provider="openai",
                suggested_action=action,
                navigate_to=route,
            )
        except Exception:
            pass

    return _smart_fallback_reply(payload.message)


from ecosystem_routes import register_ecosystem_routes  # noqa: E402
from search_streak_routes import register_search_and_streak_routes  # noqa: E402

app.include_router(auth_router)
app.include_router(profile_router)
register_ecosystem_routes(app, store)
register_search_and_streak_routes(app, store)
