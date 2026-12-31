import json
from datetime import date, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Subject, Examination, StudySession
from app.schemas.schemas import (
    ExaminationCreate,
    ExaminationUpdate,
    ExaminationResponse,
    ChecklistItem,
    StudySessionResponse,
)
from app.auth import get_current_user
from app.services.scheduler import check_conflict, minutes_to_time

router = APIRouter(prefix="/examinations", tags=["Examinations"])


def _enrich_exam(ex: Examination, subject_map: dict[int, str]) -> ExaminationResponse:
    try:
        raw_list = json.loads(ex.checklist_json or "[]")
        checklist = [ChecklistItem(**item) for item in raw_list]
    except Exception:
        checklist = []
    days_remaining = (ex.exam_date - date.today()).days
    return ExaminationResponse(
        id=ex.id,
        user_id=ex.user_id,
        subject_id=ex.subject_id,
        exam_name=ex.exam_name,
        exam_date=ex.exam_date,
        exam_time=ex.exam_time,
        syllabus_topics=ex.syllabus_topics,
        checklist=checklist,
        preparation_status=ex.preparation_status,
        created_at=ex.created_at,
        subject_name=subject_map.get(ex.subject_id),
        days_remaining=days_remaining,
    )


@router.get("/", response_model=List[ExaminationResponse])
def list_examinations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exams = (
        db.query(Examination)
        .filter(Examination.user_id == current_user.id)
        .order_by(Examination.exam_date.asc())
        .all()
    )
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    smap = {s.id: s.name for s in subjects}
    return [_enrich_exam(e, smap) for e in exams]


@router.post("/", response_model=ExaminationResponse, status_code=status.HTTP_201_CREATED)
def create_examination(
    payload: ExaminationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = (
        db.query(Subject)
        .filter(Subject.id == payload.subject_id, Subject.user_id == current_user.id)
        .first()
    )
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    checklist_data = [item.model_dump() for item in payload.checklist]
    exam = Examination(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        exam_name=payload.exam_name.strip(),
        exam_date=payload.exam_date,
        exam_time=payload.exam_time.strip(),
        syllabus_topics=payload.syllabus_topics.strip(),
        checklist_json=json.dumps(checklist_data),
        preparation_status=payload.preparation_status,
    )
    db.add(exam)
    db.commit()
    db.refresh(exam)
    return _enrich_exam(exam, {sub.id: sub.name})


@router.put("/{exam_id}", response_model=ExaminationResponse)
def update_examination(
    exam_id: int,
    payload: ExaminationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = (
        db.query(Examination)
        .filter(Examination.id == exam_id, Examination.user_id == current_user.id)
        .first()
    )
    if not exam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Examination not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "checklist" in update_data and update_data["checklist"] is not None:
        exam.checklist_json = json.dumps(update_data.pop("checklist"))

    for field, value in update_data.items():
        setattr(exam, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(exam)
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    return _enrich_exam(exam, {s.id: s.name for s in subjects})


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_examination(
    exam_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = (
        db.query(Examination)
        .filter(Examination.id == exam_id, Examination.user_id == current_user.id)
        .first()
    )
    if not exam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Examination not found.")
    db.delete(exam)
    db.commit()


@router.post("/{exam_id}/generate-revision", response_model=List[StudySessionResponse])
def generate_exam_revision(
    exam_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate focused 60-minute revision sessions leading up to the examination date."""
    exam = (
        db.query(Examination)
        .filter(Examination.id == exam_id, Examination.user_id == current_user.id)
        .first()
    )
    if not exam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Examination not found.")

    sub = db.query(Subject).filter(Subject.id == exam.subject_id).first()
    today = date.today()
    days_until = (exam.exam_date - today).days
    if days_until <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate future revision sessions for a past or today's exam.",
        )

    num_sessions = min(days_until, 5)
    created: List[StudySession] = []
    for i in range(num_sessions):
        rev_date = today + timedelta(days=i)
        # Try slots starting at 17:00, 18:30, 20:00
        for start_m in [17 * 60, 18 * 60 + 30, 20 * 60, 15 * 60]:
            s_time = minutes_to_time(start_m)
            e_time = minutes_to_time(start_m + 60)
            if not check_conflict(db, current_user.id, rev_date, s_time, e_time):
                sess = StudySession(
                    user_id=current_user.id,
                    subject_id=exam.subject_id,
                    topic_id=None,
                    title=f"Revision: {exam.exam_name}",
                    session_type="revision",
                    session_date=rev_date,
                    start_time=s_time,
                    end_time=e_time,
                    duration_minutes=60,
                    status="planned",
                    notes=f"Exam prep for {sub.name if sub else ''} ({exam.syllabus_topics[:120]})",
                    is_auto_generated=True,
                )
                db.add(sess)
                created.append(sess)
                break

    db.commit()
    for s in created:
        db.refresh(s)
    return [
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
            subject_color=sub.color if sub else "#1746A2",
        )
        for s in created
    ]
