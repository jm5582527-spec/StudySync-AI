from datetime import date, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import (
    User,
    Subject,
    Topic,
    StudySession,
    Task,
    Examination,
    ExamResult,
    StudyGoal,
)
from app.auth import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics & Intelligence"])


@router.get("/dashboard")
def get_dashboard_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    today = date.today()
    week_start = today - timedelta(days=6)

    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    topics = db.query(Topic).filter(Topic.user_id == current_user.id).all()
    sessions = db.query(StudySession).filter(StudySession.user_id == current_user.id).all()
    tasks = db.query(Task).filter(Task.user_id == current_user.id).all()
    exams = (
        db.query(Examination)
        .filter(Examination.user_id == current_user.id, Examination.exam_date >= today)
        .order_by(Examination.exam_date.asc())
        .all()
    )
    results = db.query(ExamResult).filter(ExamResult.user_id == current_user.id).all()

    completed_topics = sum(1 for t in topics if t.is_completed)
    total_topics = len(topics)
    overall_progress = round((completed_topics / total_topics) * 100, 1) if total_topics > 0 else 0.0

    pending_tasks = [t for t in tasks if t.status == "pending"]
    study_sessions_non_break = [s for s in sessions if s.session_type != "break"]
    completed_sessions = [s for s in study_sessions_non_break if s.status == "completed"]
    total_study_minutes = sum(s.duration_minutes for s in completed_sessions)

    subject_map = {s.id: s for s in subjects}

    # Today's schedule
    todays_schedule = [
        {
            "id": s.id,
            "title": s.title,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "duration_minutes": s.duration_minutes,
            "status": s.status,
            "session_type": s.session_type,
            "subject_name": subject_map[s.subject_id].name if s.subject_id in subject_map else None,
            "subject_color": subject_map[s.subject_id].color if s.subject_id in subject_map else "#1746A2",
        }
        for s in sorted(
            [s for s in sessions if s.session_date == today],
            key=lambda x: x.start_time,
        )
    ]

    # Weekly activity (last 7 days)
    weekly_activity = []
    for i in range(7):
        d = week_start + timedelta(days=i)
        day_mins = sum(
            s.duration_minutes
            for s in completed_sessions
            if s.session_date == d
        )
        planned_mins = sum(
            s.duration_minutes
            for s in study_sessions_non_break
            if s.session_date == d
        )
        weekly_activity.append(
            {
                "date": d.strftime("%a"),
                "full_date": d.isoformat(),
                "completed_hours": round(day_mins / 60, 2),
                "planned_hours": round(planned_mins / 60, 2),
            }
        )

    # Subject-wise performance & progress
    sub_results: dict[str, list[float]] = {}
    for r in results:
        sub_results.setdefault(r.subject_name, []).append(float(r.percentage))

    subject_performance = [
        {
            "subject": name,
            "average": round(sum(vals) / len(vals), 1),
        }
        for name, vals in sub_results.items()
    ]

    subject_progress = []
    for s in subjects:
        s_topics = [t for t in topics if t.subject_id == s.id]
        s_done = sum(1 for t in s_topics if t.is_completed)
        pct = round((s_done / len(s_topics)) * 100, 1) if s_topics else 0.0
        subject_progress.append(
            {
                "id": s.id,
                "name": s.name,
                "color": s.color,
                "completed": s_done,
                "total": len(s_topics),
                "percentage": pct,
            }
        )

    upcoming_assignments = [
        {
            "id": t.id,
            "title": t.title,
            "task_type": t.task_type,
            "priority": t.priority,
            "due_date": t.due_date.isoformat(),
            "is_overdue": t.due_date < today,
            "subject_name": subject_map[t.subject_id].name if t.subject_id in subject_map else None,
        }
        for t in sorted(pending_tasks, key=lambda x: x.due_date)[:5]
    ]

    upcoming_exams = [
        {
            "id": e.id,
            "exam_name": e.exam_name,
            "exam_date": e.exam_date.isoformat(),
            "exam_time": e.exam_time,
            "days_remaining": (e.exam_date - today).days,
            "preparation_status": e.preparation_status,
            "subject_name": subject_map[e.subject_id].name if e.subject_id in subject_map else None,
        }
        for e in exams[:5]
    ]

    # Dynamic AI recommendations from actual state
    ai_recommendations = []
    if not subjects:
        ai_recommendations.append(
            {
                "title": "Set Up Your Subjects",
                "message": "Add your current semester subjects and syllabus topics to unlock smart scheduling.",
                "priority": "high",
            }
        )
    else:
        overdue_cnt = sum(1 for t in pending_tasks if t.due_date < today)
        if overdue_cnt > 0:
            ai_recommendations.append(
                {
                    "title": "Overdue Tasks Attention",
                    "message": f"You have {overdue_cnt} overdue task(s). Prioritize completing them before starting new topics.",
                    "priority": "high",
                }
            )
        if exams and (exams[0].exam_date - today).days <= 14:
            ai_recommendations.append(
                {
                    "title": f"Exam Approaching: {exams[0].exam_name}",
                    "message": f"Scheduled in {(exams[0].exam_date - today).days} day(s). Generate a revision schedule in Smart Exam Prep.",
                    "priority": "high",
                }
            )
        hard_pending = [t for t in topics if not t.is_completed and t.difficulty == "hard"]
        if hard_pending:
            ai_recommendations.append(
                {
                    "title": "Tackle High-Difficulty Topics",
                    "message": f"You have {len(hard_pending)} hard topic(s) pending (e.g., '{hard_pending[0].title}'). Schedule them during peak focus hours.",
                    "priority": "medium",
                }
            )
        if not ai_recommendations:
            ai_recommendations.append(
                {
                    "title": "Maintain Study Consistency",
                    "message": "Your tasks and topics are on track. Use the Study Planner to keep your weekly momentum.",
                    "priority": "low",
                }
            )

    return {
        "cards": {
            "total_subjects": len(subjects),
            "completed_topics": completed_topics,
            "total_topics": total_topics,
            "pending_tasks": len(pending_tasks),
            "total_study_sessions": len(completed_sessions),
            "study_hours": round(total_study_minutes / 60, 1),
            "overall_progress": overall_progress,
        },
        "todays_schedule": todays_schedule,
        "weekly_activity": weekly_activity,
        "subject_performance": subject_performance,
        "subject_progress": subject_progress,
        "upcoming_assignments": upcoming_assignments,
        "upcoming_exams": upcoming_exams,
        "ai_recommendations": ai_recommendations,
    }


@router.get("/learning-gaps")
def detect_learning_gaps(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    topics = db.query(Topic).filter(Topic.user_id == current_user.id).all()
    results = db.query(ExamResult).filter(ExamResult.user_id == current_user.id).all()
    sessions = db.query(StudySession).filter(StudySession.user_id == current_user.id).all()
    goals = db.query(StudyGoal).filter(StudyGoal.user_id == current_user.id).all()

    subject_map = {s.id: s for s in subjects}

    revision_needed_topics = [
        {
            "id": t.id,
            "title": t.title,
            "chapter": t.chapter_name,
            "difficulty": t.difficulty,
            "subject_name": subject_map[t.subject_id].name if t.subject_id in subject_map else "General",
        }
        for t in topics
        if not t.is_completed and t.difficulty in ("hard", "medium")
    ][:10]

    # Weak subjects from exam results
    sub_scores: dict[str, list[float]] = {}
    for r in results:
        sub_scores.setdefault(r.subject_name, []).append(float(r.percentage))

    weak_subjects = [
        {"subject": name, "average": round(sum(v) / len(v), 1)}
        for name, v in sub_scores.items()
        if (sum(v) / len(v)) < 65.0
    ]

    missed_sessions = [
        {
            "id": s.id,
            "title": s.title,
            "date": s.session_date.isoformat(),
        }
        for s in sessions
        if s.status == "missed"
    ][:8]

    incomplete_goals = [
        {
            "id": g.id,
            "title": g.title,
            "target_date": g.target_date.isoformat(),
            "progress": round((g.current_value / g.target_value) * 100, 1) if g.target_value > 0 else 0.0,
        }
        for g in goals
        if not g.is_completed
    ]

    recommendations = []
    if weak_subjects:
        recommendations.append(
            f"Focus on {', '.join(w['subject'] for w in weak_subjects)} where average exam scores are under 65%."
        )
    if revision_needed_topics:
        recommendations.append(
            f"Break down {len(revision_needed_topics)} incomplete medium/hard topics into 45-minute focused sessions."
        )
    if missed_sessions:
        recommendations.append(
            f"Reschedule {len(missed_sessions)} missed study session(s) into upcoming free slots."
        )
    if not recommendations:
        recommendations.append(
            "No major learning gaps detected yet. Keep recording topics, sessions, and exam results."
        )

    return {
        "revision_needed_topics": revision_needed_topics,
        "weak_subjects": weak_subjects,
        "missed_sessions": missed_sessions,
        "incomplete_goals": incomplete_goals,
        "recommendations": recommendations,
    }


@router.get("/productivity")
def analyze_productivity(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    today = date.today()
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    sessions = (
        db.query(StudySession)
        .filter(StudySession.user_id == current_user.id, StudySession.session_type != "break")
        .all()
    )
    tasks = db.query(Task).filter(Task.user_id == current_user.id).all()

    total_sessions = len(sessions)
    completed_sessions = sum(1 for s in sessions if s.status == "completed")
    missed_sessions = sum(1 for s in sessions if s.status == "missed")
    planned_sessions = sum(1 for s in sessions if s.status == "planned")

    session_completion_rate = (
        round((completed_sessions / total_sessions) * 100, 1) if total_sessions > 0 else 0.0
    )

    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.status == "completed")
    task_completion_rate = (
        round((completed_tasks / total_tasks) * 100, 1) if total_tasks > 0 else 0.0
    )

    # Subject time allocation
    sub_map = {s.id: s.name for s in subjects}
    time_by_subject: dict[str, int] = {s.name: 0 for s in subjects}
    for s in sessions:
        if s.status == "completed" and s.subject_id in sub_map:
            time_by_subject[sub_map[s.subject_id]] += s.duration_minutes

    subject_allocation = [
        {"subject": k, "hours": round(v / 60, 2)} for k, v in time_by_subject.items()
    ]
    neglected_subjects = [item["subject"] for item in subject_allocation if item["hours"] == 0]

    approaching_tasks = [
        {"title": t.title, "due_date": t.due_date.isoformat()}
        for t in tasks
        if t.status == "pending" and t.due_date <= today + timedelta(days=3)
    ]

    # Weekly study pattern (last 4 weeks)
    monthly_pattern = []
    for w in range(3, -1, -1):
        w_end = today - timedelta(days=w * 7)
        w_start = w_end - timedelta(days=6)
        mins = sum(
            s.duration_minutes
            for s in sessions
            if s.status == "completed" and w_start <= s.session_date <= w_end
        )
        monthly_pattern.append(
            {"week": f"{w_start.strftime('%b %d')}", "hours": round(mins / 60, 2)}
        )

    insights = []
    if neglected_subjects:
        insights.append(
            f"Subjects with zero completed study time recorded: {', '.join(neglected_subjects)}."
        )
    if missed_sessions > 0:
        insights.append(
            f"You have {missed_sessions} missed session(s). Consider shorter 30-45 minute blocks if longer sessions are hard to finish."
        )
    if approaching_tasks:
        insights.append(
            f"{len(approaching_tasks)} task(s) are due within the next 3 days."
        )
    if not insights:
        insights.append(
            "Your session and task completion records look balanced. Keep logging completed sessions for deeper insights."
        )

    return {
        "metrics": {
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "missed_sessions": missed_sessions,
            "planned_sessions": planned_sessions,
            "session_completion_rate": session_completion_rate,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "task_completion_rate": task_completion_rate,
        },
        "subject_allocation": subject_allocation,
        "monthly_pattern": monthly_pattern,
        "approaching_tasks": approaching_tasks,
        "insights": insights,
    }
