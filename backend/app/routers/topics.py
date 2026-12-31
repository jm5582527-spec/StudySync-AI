from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Subject, Topic
from app.schemas.schemas import TopicCreate, TopicUpdate, TopicResponse
from app.auth import get_current_user

router = APIRouter(prefix="/topics", tags=["Topics"])


@router.get("/", response_model=List[TopicResponse])
def list_topics(
    subject_id: Optional[int] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Topic).filter(Topic.user_id == current_user.id)
    if subject_id is not None:
        q = q.filter(Topic.subject_id == subject_id)
    return q.order_by(Topic.is_completed.asc(), Topic.chapter_name.asc(), Topic.id.asc()).all()


@router.post("/", response_model=TopicResponse, status_code=status.HTTP_201_CREATED)
def create_topic(
    payload: TopicCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subject = (
        db.query(Subject)
        .filter(Subject.id == payload.subject_id, Subject.user_id == current_user.id)
        .first()
    )
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    topic = Topic(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        chapter_name=payload.chapter_name.strip(),
        title=payload.title.strip(),
        difficulty=payload.difficulty,
        estimated_minutes=payload.estimated_minutes,
        target_date=payload.target_date,
    )
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return topic


@router.put("/{topic_id}", response_model=TopicResponse)
def update_topic(
    topic_id: int,
    payload: TopicUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = (
        db.query(Topic)
        .filter(Topic.id == topic_id, Topic.user_id == current_user.id)
        .first()
    )
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "is_completed" in update_data:
        topic.completed_at = datetime.now(timezone.utc) if update_data["is_completed"] else None

    for field, value in update_data.items():
        setattr(topic, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(topic)
    return topic


@router.delete("/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_topic(
    topic_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = (
        db.query(Topic)
        .filter(Topic.id == topic_id, Topic.user_id == current_user.id)
        .first()
    )
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found.")
    db.delete(topic)
    db.commit()
