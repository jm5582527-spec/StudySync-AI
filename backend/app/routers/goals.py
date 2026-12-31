from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Subject, StudyGoal
from app.schemas.schemas import StudyGoalCreate, StudyGoalUpdate, StudyGoalResponse
from app.auth import get_current_user

router = APIRouter(prefix="/goals", tags=["Study Goals"])


def _enrich_goal(goal: StudyGoal, subject_map: dict[int, str]) -> StudyGoalResponse:
    pct = (
        min(100.0, round((goal.current_value / goal.target_value) * 100, 1))
        if goal.target_value > 0
        else 0.0
    )
    return StudyGoalResponse(
        id=goal.id,
        user_id=goal.user_id,
        subject_id=goal.subject_id,
        title=goal.title,
        description=goal.description,
        target_value=goal.target_value,
        current_value=goal.current_value,
        unit=goal.unit,
        target_date=goal.target_date,
        is_completed=goal.is_completed,
        created_at=goal.created_at,
        progress_percentage=pct,
        subject_name=subject_map.get(goal.subject_id) if goal.subject_id else None,
    )


@router.get("/", response_model=List[StudyGoalResponse])
def list_goals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goals = (
        db.query(StudyGoal)
        .filter(StudyGoal.user_id == current_user.id)
        .order_by(StudyGoal.is_completed.asc(), StudyGoal.target_date.asc())
        .all()
    )
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    smap = {s.id: s.name for s in subjects}
    return [_enrich_goal(g, smap) for g in goals]


@router.post("/", response_model=StudyGoalResponse, status_code=status.HTTP_201_CREATED)
def create_goal(
    payload: StudyGoalCreate,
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

    goal = StudyGoal(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        target_value=payload.target_value,
        current_value=payload.current_value,
        unit=payload.unit.strip(),
        target_date=payload.target_date,
        is_completed=payload.current_value >= payload.target_value,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    return _enrich_goal(goal, {s.id: s.name for s in subjects})


@router.put("/{goal_id}", response_model=StudyGoalResponse)
def update_goal(
    goal_id: int,
    payload: StudyGoalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goal = (
        db.query(StudyGoal)
        .filter(StudyGoal.id == goal_id, StudyGoal.user_id == current_user.id)
        .first()
    )
    if not goal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(goal, field, value.strip() if isinstance(value, str) else value)

    if goal.current_value >= goal.target_value:
        goal.is_completed = True

    db.commit()
    db.refresh(goal)
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    return _enrich_goal(goal, {s.id: s.name for s in subjects})


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goal = (
        db.query(StudyGoal)
        .filter(StudyGoal.id == goal_id, StudyGoal.user_id == current_user.id)
        .first()
    )
    if not goal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")
    db.delete(goal)
    db.commit()
