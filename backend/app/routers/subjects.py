from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Subject, Topic
from app.schemas.schemas import SubjectCreate, SubjectUpdate, SubjectResponse
from app.auth import get_current_user

router = APIRouter(prefix="/subjects", tags=["Subjects"])


def _enrich_subject(subject: Subject, topics: List[Topic]) -> SubjectResponse:
    chapters = {t.chapter_name.strip().lower() for t in topics if t.chapter_name}
    total_topics = len(topics)
    completed = sum(1 for t in topics if t.is_completed)
    pending = total_topics - completed
    pct = round((completed / total_topics) * 100, 1) if total_topics > 0 else 0.0
    return SubjectResponse(
        id=subject.id,
        user_id=subject.user_id,
        name=subject.name,
        code=subject.code,
        priority=subject.priority,
        color=subject.color,
        description=subject.description,
        created_at=subject.created_at,
        total_chapters=len(chapters),
        total_topics=total_topics,
        completed_topics=completed,
        pending_topics=pending,
        completion_percentage=pct,
    )


@router.get("/", response_model=List[SubjectResponse])
def list_subjects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subjects = (
        db.query(Subject)
        .filter(Subject.user_id == current_user.id)
        .order_by(Subject.created_at.desc())
        .all()
    )
    all_topics = db.query(Topic).filter(Topic.user_id == current_user.id).all()
    topics_by_sub: dict[int, List[Topic]] = {}
    for t in all_topics:
        topics_by_sub.setdefault(t.subject_id, []).append(t)

    return [_enrich_subject(s, topics_by_sub.get(s.id, [])) for s in subjects]


@router.post("/", response_model=SubjectResponse, status_code=status.HTTP_201_CREATED)
def create_subject(
    payload: SubjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subject = Subject(
        user_id=current_user.id,
        name=payload.name.strip(),
        code=payload.code.strip(),
        priority=payload.priority,
        color=payload.color.strip() or "#1746A2",
        description=payload.description.strip(),
    )
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return _enrich_subject(subject, [])


@router.put("/{subject_id}", response_model=SubjectResponse)
def update_subject(
    subject_id: int,
    payload: SubjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subject = (
        db.query(Subject)
        .filter(Subject.id == subject_id, Subject.user_id == current_user.id)
        .first()
    )
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(subject, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(subject)
    topics = db.query(Topic).filter(Topic.subject_id == subject.id, Topic.user_id == current_user.id).all()
    return _enrich_subject(subject, topics)


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(
    subject_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subject = (
        db.query(Subject)
        .filter(Subject.id == subject_id, Subject.user_id == current_user.id)
        .first()
    )
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")
    db.delete(subject)
    db.commit()
