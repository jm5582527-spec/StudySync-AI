from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Subject, Topic, StudySession
from app.schemas.schemas import (
    StudySessionCreate,
    StudySessionUpdate,
    StudySessionResponse,
    AutoGeneratePlanRequest,
)
from app.auth import get_current_user
from app.services.scheduler import (
    time_to_minutes,
    check_conflict,
    get_day_scheduled_minutes,
    generate_intelligent_schedule,
)

router = APIRouter(prefix="/planner", tags=["Study Planner"])


def _enrich_sessions(
    sessions: List[StudySession], db: Session, user_id: int
) -> List[StudySessionResponse]:
    subjects = db.query(Subject).filter(Subject.user_id == user_id).all()
    sub_map = {s.id: s for s in subjects}
    result = []
    for s in sessions:
        sub = sub_map.get(s.subject_id) if s.subject_id else None
        result.append(
            StudySessionResponse(
                id=s.id,
                user_id=s.user_id,
                subject_id=s.subject_id,
                topic_id=s.topic_id,
                title=s.title,
                session_type=s.session_type,
                session_date=s.session_date,
                start_time=s.start_time,
                end_time=s.end_time,
                duration_minutes=s.duration_minutes,
                status=s.status,
                notes=s.notes,
                is_auto_generated=s.is_auto_generated,
                created_at=s.created_at,
                subject_name=sub.name if sub else None,
                subject_color=sub.color if sub else "#60A5FA",
            )
        )
    return result


@router.get("/sessions", response_model=List[StudySessionResponse])
def list_sessions(
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(StudySession).filter(StudySession.user_id == current_user.id)
    if start_date:
        q = q.filter(StudySession.session_date >= start_date)
    if end_date:
        q = q.filter(StudySession.session_date <= end_date)
    sessions = q.order_by(StudySession.session_date.asc(), StudySession.start_time.asc()).all()
    return _enrich_sessions(sessions, db, current_user.id)


@router.post("/sessions", response_model=StudySessionResponse, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: StudySessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    start_m = time_to_minutes(payload.start_time)
    end_m = time_to_minutes(payload.end_time)
    if end_m <= start_m:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End time must be after start time.",
        )
    duration = end_m - start_m

    if payload.subject_id is not None:
        sub = (
            db.query(Subject)
            .filter(Subject.id == payload.subject_id, Subject.user_id == current_user.id)
            .first()
        )
        if not sub:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    if payload.topic_id is not None:
        top = (
            db.query(Topic)
            .filter(Topic.id == payload.topic_id, Topic.user_id == current_user.id)
            .first()
        )
        if not top:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found.")

    conflict = check_conflict(
        db, current_user.id, payload.session_date, payload.start_time, payload.end_time
    )
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Schedule conflict with '{conflict.title}' ({conflict.start_time} - {conflict.end_time}).",
        )

    if payload.session_type != "break":
        max_mins = int((current_user.daily_study_hours or 4.0) * 60)
        already = get_day_scheduled_minutes(db, current_user.id, payload.session_date)
        if already + duration > max_mins:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Exceeds your daily available study limit of {current_user.daily_study_hours} hours.",
            )

    session = StudySession(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        topic_id=payload.topic_id,
        title=payload.title.strip(),
        session_type=payload.session_type,
        session_date=payload.session_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        duration_minutes=duration,
        status="planned",
        notes=payload.notes.strip(),
        is_auto_generated=False,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return _enrich_sessions([session], db, current_user.id)[0]


@router.put("/sessions/{session_id}", response_model=StudySessionResponse)
def update_session(
    session_id: int,
    payload: StudySessionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(StudySession)
        .filter(StudySession.id == session_id, StudySession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found.")

    new_date = payload.session_date or session.session_date
    new_start = payload.start_time or session.start_time
    new_end = payload.end_time or session.end_time

    start_m = time_to_minutes(new_start)
    end_m = time_to_minutes(new_end)
    if end_m <= start_m:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End time must be after start time.",
        )

    if any([payload.session_date, payload.start_time, payload.end_time]):
        conflict = check_conflict(
            db, current_user.id, new_date, new_start, new_end, exclude_session_id=session.id
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Schedule conflict with '{conflict.title}' ({conflict.start_time} - {conflict.end_time}).",
            )

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(session, field, value.strip() if isinstance(value, str) else value)

    session.duration_minutes = end_m - start_m
    db.commit()
    db.refresh(session)
    return _enrich_sessions([session], db, current_user.id)[0]


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(StudySession)
        .filter(StudySession.id == session_id, StudySession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found.")
    db.delete(session)
    db.commit()


@router.post("/auto-generate", response_model=List[StudySessionResponse])
def auto_generate_plan(
    payload: AutoGeneratePlanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = generate_intelligent_schedule(
        db=db,
        user=current_user,
        start_date=payload.start_date,
        days=payload.days,
        daily_hours=payload.daily_hours,
        preferred_start_time=payload.preferred_start_time,
        include_breaks=payload.include_breaks,
        replace_existing_auto=payload.replace_existing_auto,
    )
    return _enrich_sessions(sessions, db, current_user.id)
