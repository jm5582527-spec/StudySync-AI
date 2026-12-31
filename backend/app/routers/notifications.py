from datetime import date, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Notification, Task, Examination, StudySession
from app.schemas.schemas import NotificationResponse
from app.auth import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])


def _sync_dynamic_notifications(user_id: int, db: Session):
    """Create timely notifications for upcoming exams, due tasks, and today's sessions if not already present."""
    today = date.today()
    soon = today + timedelta(days=3)

    existing_titles = {
        n.title
        for n in db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read.is_(False))
        .all()
    }

    new_items: List[Notification] = []

    upcoming_exams = (
        db.query(Examination)
        .filter(
            Examination.user_id == user_id,
            Examination.exam_date >= today,
            Examination.exam_date <= soon,
        )
        .all()
    )
    for ex in upcoming_exams:
        title = f"Upcoming Exam: {ex.exam_name}"
        if title not in existing_titles:
            days_left = (ex.exam_date - today).days
            when = "today" if days_left == 0 else f"in {days_left} day(s)"
            new_items.append(
                Notification(
                    user_id=user_id,
                    title=title,
                    message=f"{ex.exam_name} is scheduled {when} ({ex.exam_date.isoformat()}).",
                    notification_type="exam",
                )
            )
            existing_titles.add(title)

    due_tasks = (
        db.query(Task)
        .filter(
            Task.user_id == user_id,
            Task.status == "pending",
            Task.due_date <= soon,
        )
        .all()
    )
    for t in due_tasks:
        title = f"Task Due: {t.title}"
        if title not in existing_titles:
            status_txt = "overdue" if t.due_date < today else f"due on {t.due_date.isoformat()}"
            new_items.append(
                Notification(
                    user_id=user_id,
                    title=title,
                    message=f"{t.task_type} '{t.title}' is {status_txt}.",
                    notification_type="assignment",
                )
            )
            existing_titles.add(title)

    today_sessions = (
        db.query(StudySession)
        .filter(
            StudySession.user_id == user_id,
            StudySession.session_date == today,
            StudySession.status == "planned",
        )
        .count()
    )
    if today_sessions > 0:
        title = f"Today's Study Plan ({today.isoformat()})"
        if title not in existing_titles:
            new_items.append(
                Notification(
                    user_id=user_id,
                    title=title,
                    message=f"You have {today_sessions} planned study session(s) scheduled for today.",
                    notification_type="session",
                )
            )

    if new_items:
        db.add_all(new_items)
        db.commit()


@router.get("/", response_model=List[NotificationResponse])
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _sync_dynamic_notifications(current_user.id, db)
    return (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.is_read.asc(), Notification.created_at.desc())
        .limit(50)
        .all()
    )


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == current_user.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif


@router.post("/mark-all-read")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read.is_(False),
    ).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read."}
