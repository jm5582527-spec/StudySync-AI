from datetime import date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, or_

from app.core.config import get_settings
from app.database import get_db
from app.models.models import (
    User,
    Subject,
    Topic,
    StudySession,
    Task,
    Examination,
    StudyGoal,
    AcademicCategory,
)
from app.schemas.schemas import (
    UserResponse,
    TokenResponse,
    AdminSetupRequest,
    AdminStudentSummary,
    AdminProfileUpdate,
    AdminPasswordChange,
    AdminUserStatusUpdate,
    AcademicCategoryCreate,
    AcademicCategoryResponse,
)
from app.auth import require_admin, hash_password, verify_password, create_access_token

router = APIRouter(prefix="/admin", tags=["Administrator"])
settings = get_settings()


@router.get("/stats")
def get_platform_stats(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Aggregate platform-wide statistics from actual database records."""
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_students = db.query(func.count(User.id)).filter(User.role == "student").scalar() or 0
    active_students = (
        db.query(func.count(User.id))
        .filter(User.role == "student", User.is_active.is_(True))
        .scalar()
        or 0
    )
    total_subjects = db.query(func.count(Subject.id)).scalar() or 0
    total_topics = db.query(func.count(Topic.id)).scalar() or 0
    completed_topics = (
        db.query(func.count(Topic.id)).filter(Topic.is_completed.is_(True)).scalar() or 0
    )
    total_sessions = (
        db.query(func.count(StudySession.id))
        .filter(StudySession.session_type != "break")
        .scalar()
        or 0
    )
    completed_sessions = (
        db.query(func.count(StudySession.id))
        .filter(StudySession.session_type != "break", StudySession.status == "completed")
        .scalar()
        or 0
    )
    total_tasks = db.query(func.count(Task.id)).scalar() or 0
    completed_tasks = (
        db.query(func.count(Task.id)).filter(Task.status == "completed").scalar() or 0
    )
    total_exams = db.query(func.count(Examination.id)).scalar() or 0
    total_goals = db.query(func.count(StudyGoal.id)).scalar() or 0

    return {
        "total_users": total_users,
        "total_students": total_students,
        "active_students": active_students,
        "inactive_students": total_students - active_students,
        "total_subjects": total_subjects,
        "total_topics": total_topics,
        "completed_topics": completed_topics,
        "total_study_sessions": total_sessions,
        "completed_study_sessions": completed_sessions,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "total_examinations": total_exams,
        "total_goals": total_goals,
    }


@router.get("/students", response_model=List[AdminStudentSummary])
def list_students(
    search: Optional[str] = Query(default=None),
    status_filter: str = Query(default="all", pattern="^(all|active|inactive)$"),
    year: Optional[str] = Query(default=None),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(User).filter(User.role == "student")

    if status_filter == "active":
        q = q.filter(User.is_active.is_(True))
    elif status_filter == "inactive":
        q = q.filter(User.is_active.is_(False))

    if year and year != "all":
        q = q.filter(User.year_of_study == year)

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(
            or_(
                User.full_name.ilike(term),
                User.email.ilike(term),
                User.college_name.ilike(term),
                User.department.ilike(term),
                User.course.ilike(term),
            )
        )

    students = q.order_by(User.created_at.desc()).all()
    if not students:
        return []

    sub_counts = dict(
        db.query(Subject.user_id, func.count(Subject.id)).group_by(Subject.user_id).all()
    )
    sess_counts = dict(
        db.query(StudySession.user_id, func.count(StudySession.id))
        .filter(StudySession.session_type != "break")
        .group_by(StudySession.user_id)
        .all()
    )
    task_counts = dict(
        db.query(Task.user_id, func.count(Task.id)).group_by(Task.user_id).all()
    )

    return [
        AdminStudentSummary(
            id=s.id,
            full_name=s.full_name,
            email=s.email,
            role=s.role,
            college_name=s.college_name,
            department=s.department,
            course=s.course,
            year_of_study=s.year_of_study,
            daily_study_hours=s.daily_study_hours,
            is_active=s.is_active,
            created_at=s.created_at,
            subjects_count=sub_counts.get(s.id, 0),
            sessions_count=sess_counts.get(s.id, 0),
            tasks_count=task_counts.get(s.id, 0),
        )
        for s in students
    ]


@router.patch("/students/{student_id}/status", response_model=UserResponse)
def toggle_student_status(
    student_id: int,
    payload: AdminUserStatusUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    student = db.query(User).filter(User.id == student_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")
    student.is_active = payload.is_active
    db.commit()
    db.refresh(student)
    return student


@router.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(
    student_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    student = db.query(User).filter(User.id == student_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")
    db.delete(student)
    db.commit()


@router.get("/analytics")
def get_aggregated_analytics(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Aggregated platform analytics from real database records (no private marks exposed)."""
    today = date.today()
    students = db.query(User).filter(User.role == "student").all()

    # Daily student registrations over last 14 days
    reg_by_day: dict[str, int] = {}
    for i in range(13, -1, -1):
        d = (today - timedelta(days=i)).isoformat()
        reg_by_day[d] = 0
    for s in students:
        d_str = s.created_at.date().isoformat()
        if d_str in reg_by_day:
            reg_by_day[d_str] += 1
    registration_trend = [{"date": k[5:], "registrations": v} for k, v in reg_by_day.items()]

    # Session status breakdown
    sess_rows = (
        db.query(StudySession.status, func.count(StudySession.id))
        .filter(StudySession.session_type != "break")
        .group_by(StudySession.status)
        .all()
    )
    session_breakdown = [{"status": st.capitalize(), "count": cnt} for st, cnt in sess_rows]

    # Task status breakdown
    task_rows = db.query(Task.status, func.count(Task.id)).group_by(Task.status).all()
    task_breakdown = [{"status": st.capitalize(), "count": cnt} for st, cnt in task_rows]

    # Students by year of study
    year_counts: dict[str, int] = {}
    for s in students:
        yr = s.year_of_study.strip() or "Unspecified"
        year_counts[yr] = year_counts.get(yr, 0) + 1
    year_distribution = [{"year": k, "students": v} for k, v in year_counts.items()]

    return {
        "registration_trend": registration_trend,
        "session_breakdown": session_breakdown,
        "task_breakdown": task_breakdown,
        "year_distribution": year_distribution,
    }


@router.get("/settings")
def get_admin_settings(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    db_backend = "PostgreSQL" if "postgresql" in settings.DATABASE_URL else "SQLite"
    return {
        "admin": UserResponse.model_validate(admin),
        "platform": {
            "app_name": settings.APP_NAME,
            "environment": settings.ENVIRONMENT,
            "database_backend": db_backend,
            "gemini_configured": bool((settings.GEMINI_API_KEY or "").strip()),
            "gemini_model": settings.GEMINI_MODEL,
        },
    }


@router.put("/settings/profile", response_model=UserResponse)
def update_admin_profile(
    payload: AdminProfileUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(admin, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(admin)
    return admin


@router.put("/settings/password")
def change_admin_password(
    payload: AdminPasswordChange,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, admin.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    admin.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"message": "Administrator password updated successfully."}


@router.get("/categories", response_model=List[AcademicCategoryResponse])
def list_categories(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(AcademicCategory).order_by(AcademicCategory.name.asc()).all()


@router.post("/categories", response_model=AcademicCategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: AcademicCategoryCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    existing = (
        db.query(AcademicCategory)
        .filter(func.lower(AcademicCategory.name) == payload.name.strip().lower())
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Category already exists.",
        )
    cat = AcademicCategory(name=payload.name.strip(), description=payload.description.strip())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    cat = db.query(AcademicCategory).filter(AcademicCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    db.delete(cat)
    db.commit()
