import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import get_settings

settings = get_settings()

db_url = settings.DATABASE_URL
# On serverless environments (e.g. Vercel) without PostgreSQL, SQLite must use /tmp
if os.environ.get("VERCEL") and db_url == "sqlite:///./studysync.db":
    db_url = "sqlite:////tmp/studysync.db"

# Normalize postgres:// to postgresql+psycopg:// for SQLAlchemy 2 + psycopg3
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+psycopg://", 1)
elif db_url.startswith("postgresql://") and "+psycopg" not in db_url:
    db_url = db_url.replace("postgresql://", "postgresql+psycopg://", 1)

connect_args = {"check_same_thread": False} if db_url.startswith("sqlite") else {}

engine = create_engine(
    db_url,
    connect_args=connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Yield a SQLAlchemy database session and close it on exit."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
