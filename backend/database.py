from __future__ import annotations

import logging
import os
from collections.abc import Generator
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

logger = logging.getLogger("interactup.database")


def _normalize_database_url(raw: str) -> str:
    url = raw.strip()
    if not url:
        raise RuntimeError("DATABASE_URL is not configured")
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]

    # Ensure SSL is enabled for Neon PostgreSQL hosts without modifying .env
    parts = urlsplit(url)
    if parts.hostname and "neon.tech" in parts.hostname:
        query = dict(parse_qsl(parts.query, keep_blank_values=True))
        if "sslmode" not in query:
            query["sslmode"] = "require"
            url = urlunsplit(
                (parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment)
            )
    return url


DATABASE_URL = _normalize_database_url(os.getenv("DATABASE_URL", ""))

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
    connect_args={"connect_timeout": 15},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def verify_db_connection() -> bool:
    """Lightweight read-only connectivity check (does NOT mutate schema or data)."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Database connectivity check succeeded (Neon PostgreSQL).")
        return True
    except Exception as exc:
        logger.error("Database connectivity check failed: %s", exc.__class__.__name__)
        return False


def _ensure_user_profile_columns() -> None:
    """Opt-in helper only — never run automatically in production."""
    alter_statements = [
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS college VARCHAR(180)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS campus_chapter VARCHAR(120)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS skills TEXT",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS github_url VARCHAR(300)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS linkedin_url VARCHAR(300)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS theme_preference VARCHAR(20) DEFAULT 'dark'",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS notifications_email BOOLEAN DEFAULT TRUE",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS notifications_activity BOOLEAN DEFAULT TRUE",
    ]
    with engine.begin() as conn:
        for stmt in alter_statements:
            conn.execute(text(stmt))


def init_db() -> None:
    """Opt-in local bootstrap only. Use Alembic migrations for schema changes."""
    import models  # noqa: F401 — ensure ORM models are registered on Base.metadata

    Base.metadata.create_all(bind=engine)
    _ensure_user_profile_columns()
