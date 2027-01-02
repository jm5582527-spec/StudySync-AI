import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import get_settings

settings = get_settings()

db_url = (settings.DATABASE_URL or "").strip() or "sqlite:///./studysync.db"

# On serverless environments (e.g. Vercel) without PostgreSQL, SQLite must use /tmp
if os.environ.get("VERCEL") and db_url == "sqlite:///./studysync.db":
    db_url = "sqlite:////tmp/studysync.db"

# Normalize PostgreSQL URLs to SQLAlchemy 2 + psycopg3 driver
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+psycopg://", 1)
elif db_url.startswith("postgresql+psycopg2://"):
    db_url = db_url.replace("postgresql+psycopg2://", "postgresql+psycopg://", 1)
elif db_url.startswith("postgresql://") and "+psycopg" not in db_url:
    db_url = db_url.replace("postgresql://", "postgresql+psycopg://", 1)

is_sqlite = db_url.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}
engine_kwargs = {"connect_args": connect_args, "pool_pre_ping": True}
if not is_sqlite:
    engine_kwargs["pool_recycle"] = 300

engine = create_engine(db_url, **engine_kwargs)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def is_persistent_db() -> bool:
    if not is_sqlite:
        return True
    return not bool(os.environ.get("VERCEL"))


def get_db():
    """Yield a SQLAlchemy database session and close it on exit."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
