from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.config import get_settings
from app.database import Base, engine, SessionLocal, is_persistent_db, is_sqlite
from app.models.models import User, AcademicCategory
from app.auth import hash_password
from app.services.email_service import (
    is_email_configured,
    get_email_provider,
    get_email_diagnostics,
)
from app.routers import (
    auth,
    users,
    subjects,
    topics,
    planner,
    tasks,
    examinations,
    performance,
    prediction,
    analytics,
    goals,
    notifications,
    assistant,
    admin,
)

settings = get_settings()


def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Sync authorized administrator from backend environment configuration
        admin_email = (settings.ADMIN_EMAIL or "").strip().lower()
        admin_password = (settings.ADMIN_PASSWORD or "").strip()
        if admin_email and admin_password:
            existing_admin = db.query(User).filter(User.email == admin_email).first()
            if not existing_admin:
                db.add(
                    User(
                        full_name=settings.ADMIN_FULL_NAME.strip() or "StudySync Administrator",
                        email=admin_email,
                        hashed_password=hash_password(admin_password),
                        role="admin",
                        college_name="StudySync Platform",
                        department="Administration",
                        course="Platform Ops",
                        year_of_study="Staff",
                        daily_study_hours=4.0,
                        is_active=True,
                    )
                )

        # Seed default academic categories if empty
        if db.query(AcademicCategory).count() == 0:
            defaults = [
                ("Computer Science & Engineering", "Algorithms, Databases, OS, AI & Software Engineering"),
                ("Mathematics & Statistics", "Calculus, Linear Algebra, Probability, Discrete Math"),
                ("Natural Sciences", "Physics, Chemistry, Biology & Environmental Science"),
                ("Business & Economics", "Accounting, Microeconomics, Finance & Management"),
                ("Humanities & Languages", "Literature, History, Philosophy & Communication"),
            ]
            for name, desc in defaults:
                db.add(AcademicCategory(name=name, description=desc))

        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="StudySync AI API",
    description="AI-Powered Intelligent Study Scheduling & Learning Analytics Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = auth.limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(users.router, prefix=API_PREFIX)
app.include_router(subjects.router, prefix=API_PREFIX)
app.include_router(topics.router, prefix=API_PREFIX)
app.include_router(planner.router, prefix=API_PREFIX)
app.include_router(tasks.router, prefix=API_PREFIX)
app.include_router(examinations.router, prefix=API_PREFIX)
app.include_router(performance.router, prefix=API_PREFIX)
app.include_router(prediction.router, prefix=API_PREFIX)
app.include_router(analytics.router, prefix=API_PREFIX)
app.include_router(goals.router, prefix=API_PREFIX)
app.include_router(notifications.router, prefix=API_PREFIX)
app.include_router(assistant.router, prefix=API_PREFIX)
app.include_router(admin.router, prefix=API_PREFIX)


@app.get("/")
def root():
    return {
        "app": settings.APP_NAME,
        "status": "running",
        "health": "/health",
        "docs": "/docs",
        "api_prefix": API_PREFIX,
    }


@app.get("/health")
@app.get(f"{API_PREFIX}/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "database_backend": "sqlite" if is_sqlite else "postgresql",
        "database_persistent": is_persistent_db(),
        "email_configured": is_email_configured(),
        "email_provider": get_email_provider(),
        "email_diagnostics": get_email_diagnostics(),
    }

