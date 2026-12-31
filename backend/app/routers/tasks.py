from datetime import date, datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Subject, Task
from app.schemas.schemas import TaskCreate, TaskUpdate, TaskResponse
from app.auth import get_current_user

router = APIRouter(prefix="/tasks", tags=["Tasks"])


def _enrich_task(task: Task, subject_map: dict[int, str]) -> TaskResponse:
    today = date.today()
    is_overdue = task.status == "pending" and task.due_date < today
    return TaskResponse(
        id=task.id,
        user_id=task.user_id,
        subject_id=task.subject_id,
        title=task.title,
        description=task.description,
        task_type=task.task_type,
        priority=task.priority,
        due_date=task.due_date,
        estimated_minutes=task.estimated_minutes,
        status=task.status,
        completed_at=task.completed_at,
        created_at=task.created_at,
        subject_name=subject_map.get(task.subject_id) if task.subject_id else None,
        is_overdue=is_overdue,
    )


@router.get("/", response_model=List[TaskResponse])
def list_tasks(
    filter_by: Optional[str] = Query(
        default="all",
        pattern="^(all|pending|completed|overdue|high_priority)$",
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Task).filter(Task.user_id == current_user.id)
    today = date.today()

    if filter_by == "pending":
        q = q.filter(Task.status == "pending")
    elif filter_by == "completed":
        q = q.filter(Task.status == "completed")
    elif filter_by == "overdue":
        q = q.filter(Task.status == "pending", Task.due_date < today)
    elif filter_by == "high_priority":
        q = q.filter(Task.priority == "high")

    tasks = q.order_by(Task.status.asc(), Task.due_date.asc()).all()
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    subject_map = {s.id: s.name for s in subjects}
    return [_enrich_task(t, subject_map) for t in tasks]


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.subject_id is not None:
        sub = (
            db.query(Subject)
            .filter(Subject.id == payload.subject_id, Subject.user_id == current_user.id)
            .first()
        )
        if not sub:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    task = Task(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        task_type=payload.task_type,
        priority=payload.priority,
        due_date=payload.due_date,
        estimated_minutes=payload.estimated_minutes,
        status="pending",
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    return _enrich_task(task, {s.id: s.name for s in subjects})


@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "subject_id" in update_data and update_data["subject_id"] is not None:
        sub = (
            db.query(Subject)
            .filter(Subject.id == update_data["subject_id"], Subject.user_id == current_user.id)
            .first()
        )
        if not sub:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    if "status" in update_data:
        task.completed_at = (
            datetime.now(timezone.utc) if update_data["status"] == "completed" else None
        )

    for field, value in update_data.items():
        setattr(task, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(task)
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    return _enrich_task(task, {s.id: s.name for s in subjects})


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    db.delete(task)
    db.commit()
