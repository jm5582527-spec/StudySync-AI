from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import numpy as np

try:
    from sklearn.linear_model import Ridge as SklearnRidge
except (ImportError, OSError):
    SklearnRidge = None


class _NumpyRidge:
    """Exact closed-form Ridge regression fallback when sklearn C-extensions are blocked by OS policy."""

    def __init__(self, alpha: float = 1.0):
        self.alpha = alpha
        self.coef_ = np.array([0.0])
        self.intercept_ = 0.0

    def fit(self, X: np.ndarray, y: np.ndarray):
        x_mean = float(np.mean(X))
        y_mean = float(np.mean(y))
        xc = X.ravel() - x_mean
        yc = y - y_mean
        denom = float(np.dot(xc, xc) + self.alpha)
        slope = float(np.dot(xc, yc) / denom) if denom > 0 else 0.0
        self.coef_ = np.array([slope])
        self.intercept_ = y_mean - slope * x_mean
        return self

    def predict(self, X: np.ndarray) -> np.ndarray:
        return self.intercept_ + self.coef_[0] * X.ravel()

from app.database import get_db
from app.models.models import User, ExamResult, StudySession, Topic
from app.auth import get_current_user

router = APIRouter(prefix="/prediction", tags=["AI Performance Prediction"])


@router.get("/")
def predict_performance(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Predict future academic performance using historical exam results and study activity.
    Refuses to fabricate predictions when fewer than 3 historical exam records exist.
    """
    results = (
        db.query(ExamResult)
        .filter(ExamResult.user_id == current_user.id)
        .order_by(ExamResult.exam_date.asc())
        .all()
    )

    if len(results) < 3:
        return {
            "sufficient_data": False,
            "minimum_required": 3,
            "current_records": len(results),
            "message": (
                "Insufficient historical data for reliable prediction. "
                f"Please record at least 3 examination results (currently {len(results)})."
            ),
            "disclaimer": (
                "Estimates require historical data and are never fabricated. "
                "Predictions are statistical estimates, not guaranteed results."
            ),
        }

    # Build time-series + study context features
    percentages = np.array([float(r.percentage) for r in results], dtype=float)
    indices = np.arange(len(percentages)).reshape(-1, 1)

    model = SklearnRidge(alpha=1.0) if SklearnRidge is not None else _NumpyRidge(alpha=1.0)
    model.fit(indices, percentages)

    next_idx = np.array([[len(percentages)]])
    raw_pred = float(model.predict(next_idx)[0])
    predicted_score = round(max(0.0, min(100.0, raw_pred)), 1)

    residuals = percentages - model.predict(indices)
    std_err = float(np.std(residuals)) if len(residuals) > 1 else 5.0
    margin = round(max(2.5, min(15.0, std_err * 1.28)), 1)
    lower_bound = round(max(0.0, predicted_score - margin), 1)
    upper_bound = round(min(100.0, predicted_score + margin), 1)

    # Confidence indicator based on sample count and residual variance
    if len(results) >= 6 and std_err < 8:
        confidence = "Moderate-High"
    elif len(results) >= 4 and std_err < 12:
        confidence = "Moderate"
    else:
        confidence = "Low (Small Sample)"

    slope = float(model.coef_[0])

    # Subject-level attention
    by_subject: dict[str, list[float]] = {}
    for r in results:
        by_subject.setdefault(r.subject_name, []).append(float(r.percentage))

    subjects_needing_attention = [
        {"subject": sub, "average": round(sum(vals) / len(vals), 1)}
        for sub, vals in by_subject.items()
        if (sum(vals) / len(vals)) < 70.0
    ]

    # Study activity context (observed, not claimed as causal)
    completed_sessions = (
        db.query(StudySession)
        .filter(StudySession.user_id == current_user.id, StudySession.status == "completed")
        .count()
    )
    total_topics = db.query(Topic).filter(Topic.user_id == current_user.id).count()
    completed_topics = (
        db.query(Topic)
        .filter(Topic.user_id == current_user.id, Topic.is_completed.is_(True))
        .count()
    )
    topic_completion_rate = round((completed_topics / total_topics) * 100, 1) if total_topics > 0 else 0.0

    factors = [
        f"Historical exam trend slope: {slope:+.2f}% per assessment across {len(results)} records.",
        f"Completed study sessions recorded: {completed_sessions}.",
        f"Syllabus topic completion rate: {topic_completion_rate}% ({completed_topics}/{total_topics}).",
    ]

    recommendations = []
    if subjects_needing_attention:
        sub_names = ", ".join(s["subject"] for s in subjects_needing_attention)
        recommendations.append(f"Allocate extra revision blocks to: {sub_names}.")
    if slope < 0:
        recommendations.append(
            "Recent scores show a slight downward slope; focus on reviewing past exam mistakes."
        )
    if topic_completion_rate < 60:
        recommendations.append(
            "Increasing topic completion above 70% before upcoming exams can strengthen readiness."
        )
    if not recommendations:
        recommendations.append(
            "Continue consistent scheduled study sessions and timed practice quizzes."
        )

    historical_series = [
        {
            "label": f"{r.exam_name} ({r.subject_name})",
            "date": r.exam_date.isoformat(),
            "actual": round(float(r.percentage), 1),
        }
        for r in results
    ]
    historical_series.append(
        {
            "label": "Estimated Next Assessment",
            "date": "Estimate",
            "predicted": predicted_score,
        }
    )

    return {
        "sufficient_data": True,
        "current_records": len(results),
        "predicted_score": predicted_score,
        "predicted_range": {"low": lower_bound, "high": upper_bound},
        "confidence": confidence,
        "trend_slope": round(slope, 2),
        "historical_series": historical_series,
        "influencing_factors": factors,
        "subjects_needing_attention": subjects_needing_attention,
        "recommendations": recommendations,
        "disclaimer": (
            "This is a statistical estimate based on your historical records using Ridge regression. "
            "It is not a guaranteed score, and observed study metrics represent correlations rather than proven causation."
        ),
    }
