from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import pandas as pd
import numpy as np

from app.database import get_db
from app.models.models import User, Subject, ExamResult
from app.schemas.schemas import ExamResultCreate, ExamResultResponse
from app.auth import get_current_user

router = APIRouter(prefix="/performance", tags=["Performance Analytics"])


@router.get("/results", response_model=List[ExamResultResponse])
def list_results(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ExamResult)
        .filter(ExamResult.user_id == current_user.id)
        .order_by(ExamResult.exam_date.desc())
        .all()
    )


@router.post("/results", response_model=ExamResultResponse, status_code=status.HTTP_201_CREATED)
def create_result(
    payload: ExamResultCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.marks_obtained > payload.max_marks:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Marks obtained cannot exceed maximum marks.",
        )

    if payload.subject_id is not None:
        sub = (
            db.query(Subject)
            .filter(Subject.id == payload.subject_id, Subject.user_id == current_user.id)
            .first()
        )
        if not sub:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    pct = round((payload.marks_obtained / payload.max_marks) * 100, 2)
    res = ExamResult(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        subject_name=payload.subject_name.strip(),
        exam_name=payload.exam_name.strip(),
        marks_obtained=payload.marks_obtained,
        max_marks=payload.max_marks,
        percentage=pct,
        exam_date=payload.exam_date,
    )
    db.add(res)
    db.commit()
    db.refresh(res)
    return res


@router.delete("/results/{result_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_result(
    result_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = (
        db.query(ExamResult)
        .filter(ExamResult.id == result_id, ExamResult.user_id == current_user.id)
        .first()
    )
    if not res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result not found.")
    db.delete(res)
    db.commit()


@router.get("/analytics")
def get_performance_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    results = (
        db.query(ExamResult)
        .filter(ExamResult.user_id == current_user.id)
        .order_by(ExamResult.exam_date.asc())
        .all()
    )

    if not results:
        return {
            "has_data": False,
            "total_records": 0,
            "overall_average": None,
            "highest_score": None,
            "lowest_score": None,
            "trend_direction": "insufficient_data",
            "trend_delta": 0.0,
            "subject_averages": [],
            "monthly_trend": [],
            "distribution": [],
            "strengths": [],
            "needs_attention": [],
            "suggestions": [
                "Record your examination or test scores to unlock subject-wise analytics and trend tracking."
            ],
        }

    df = pd.DataFrame(
        [
            {
                "subject": r.subject_name,
                "exam_name": r.exam_name,
                "percentage": float(r.percentage),
                "exam_date": pd.to_datetime(r.exam_date),
            }
            for r in results
        ]
    )

    overall_avg = round(float(np.mean(df["percentage"])), 2)
    highest = round(float(np.max(df["percentage"])), 2)
    lowest = round(float(np.min(df["percentage"])), 2)

    # Trend calculation comparing second half vs first half if >= 2 records
    trend_direction = "stable"
    trend_delta = 0.0
    if len(df) >= 2:
        mid = len(df) // 2
        first_avg = float(df.iloc[:mid]["percentage"].mean())
        second_avg = float(df.iloc[mid:]["percentage"].mean())
        trend_delta = round(second_avg - first_avg, 2)
        if trend_delta >= 2.0:
            trend_direction = "improving"
        elif trend_delta <= -2.0:
            trend_direction = "declining"

    # Subject averages
    sub_group = df.groupby("subject")["percentage"].agg(["mean", "count", "max", "min"]).reset_index()
    subject_averages = [
        {
            "subject": row["subject"],
            "average": round(float(row["mean"]), 2),
            "count": int(row["count"]),
            "highest": round(float(row["max"]), 2),
            "lowest": round(float(row["min"]), 2),
        }
        for _, row in sub_group.iterrows()
    ]
    subject_averages.sort(key=lambda x: x["average"], reverse=True)

    # Monthly trend
    df["month"] = df["exam_date"].dt.strftime("%Y-%m")
    month_group = df.groupby("month")["percentage"].mean().reset_index().sort_values("month")
    monthly_trend = [
        {"month": row["month"], "average": round(float(row["percentage"]), 2)}
        for _, row in month_group.iterrows()
    ]

    # Distribution buckets
    bins = [
        ("90-100%", int(((df["percentage"] >= 90) & (df["percentage"] <= 100)).sum())),
        ("75-89%", int(((df["percentage"] >= 75) & (df["percentage"] < 90)).sum())),
        ("60-74%", int(((df["percentage"] >= 60) & (df["percentage"] < 75)).sum())),
        ("Below 60%", int((df["percentage"] < 60).sum())),
    ]
    distribution = [{"range": label, "count": cnt} for label, cnt in bins]

    strengths = [s for s in subject_averages if s["average"] >= 75.0]
    needs_attention = [s for s in subject_averages if s["average"] < 65.0]

    suggestions = []
    if needs_attention:
        names = ", ".join(s["subject"] for s in needs_attention[:3])
        suggestions.append(
            f"Prioritize revision and practice sessions for {names}, where average scores are below 65%."
        )
    if trend_direction == "declining":
        suggestions.append(
            "Recent assessment scores show a downward trend. Review missed topics and schedule shorter, more frequent revision blocks."
        )
    elif trend_direction == "improving":
        suggestions.append(
            "Your recent scores show an upward trend. Maintain your current study cadence and continue practice testing."
        )
    if not suggestions:
        suggestions.append(
            "Consistent performance across recorded assessments. Focus on timed mock tests to push scores higher."
        )

    return {
        "has_data": True,
        "total_records": len(results),
        "overall_average": overall_avg,
        "highest_score": highest,
        "lowest_score": lowest,
        "trend_direction": trend_direction,
        "trend_delta": trend_delta,
        "subject_averages": subject_averages,
        "monthly_trend": monthly_trend,
        "distribution": distribution,
        "strengths": strengths,
        "needs_attention": needs_attention,
        "suggestions": suggestions,
    }
