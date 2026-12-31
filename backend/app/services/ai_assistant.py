from datetime import date
from typing import Optional
import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.models import User, Subject, Topic, Task, Examination, ExamResult

settings = get_settings()


def _build_student_context(user: User, db: Session) -> str:
    subjects = db.query(Subject).filter(Subject.user_id == user.id).all()
    topics = db.query(Topic).filter(Topic.user_id == user.id).all()
    pending_tasks = (
        db.query(Task)
        .filter(Task.user_id == user.id, Task.status == "pending")
        .order_by(Task.due_date.asc())
        .limit(5)
        .all()
    )
    upcoming_exams = (
        db.query(Examination)
        .filter(Examination.user_id == user.id, Examination.exam_date >= date.today())
        .order_by(Examination.exam_date.asc())
        .limit(5)
        .all()
    )
    results = (
        db.query(ExamResult)
        .filter(ExamResult.user_id == user.id)
        .order_by(ExamResult.exam_date.desc())
        .limit(5)
        .all()
    )

    pending_topics = [t for t in topics if not t.is_completed]
    completed_topics = [t for t in topics if t.is_completed]

    lines = [
        f"Student: {user.full_name} ({user.course or 'Student'}, {user.year_of_study or ''})",
        f"Daily Study Target: {user.daily_study_hours} hours/day",
        f"Subjects ({len(subjects)}): {', '.join(s.name for s in subjects) or 'None yet'}",
        f"Topics: {len(completed_topics)} completed, {len(pending_topics)} pending",
    ]
    if pending_tasks:
        lines.append(
            "Upcoming Tasks: "
            + "; ".join(f"{t.title} (due {t.due_date.isoformat()}, {t.priority})" for t in pending_tasks)
        )
    if upcoming_exams:
        lines.append(
            "Upcoming Exams: "
            + "; ".join(f"{e.exam_name} on {e.exam_date.isoformat()}" for e in upcoming_exams)
        )
    if results:
        lines.append(
            "Recent Results: "
            + "; ".join(f"{r.subject_name} {r.exam_name}: {r.percentage}%" for r in results)
        )
    return "\n".join(lines)


def _rule_based_response(
    message: str,
    user: User,
    db: Session,
    notes_context: Optional[str] = None,
) -> str:
    msg = message.lower()

    subjects = db.query(Subject).filter(Subject.user_id == user.id).all()
    topics = db.query(Topic).filter(Topic.user_id == user.id).all()
    pending_topics = [t for t in topics if not t.is_completed]
    pending_tasks = (
        db.query(Task)
        .filter(Task.user_id == user.id, Task.status == "pending")
        .order_by(Task.due_date.asc())
        .all()
    )
    exams = (
        db.query(Examination)
        .filter(Examination.user_id == user.id, Examination.exam_date >= date.today())
        .order_by(Examination.exam_date.asc())
        .all()
    )
    results = db.query(ExamResult).filter(ExamResult.user_id == user.id).all()

    if notes_context and notes_context.strip():
        sentences = [s.strip() for s in notes_context.replace("\n", ". ").split(".") if len(s.strip()) > 15]
        key_points = sentences[:5]
        bullet_list = "\n".join(f"- {pt}." for pt in key_points) if key_points else f"- {notes_context[:300]}"
        return (
            "Here is a structured summary of your notes:\n\n"
            f"{bullet_list}\n\n"
            "Study Tip: Convert each bullet above into a self-test question to reinforce active recall."
        )

    if any(k in msg for k in ["schedule", "timetable", "plan", "organize", "study today"]):
        if not pending_topics and not pending_tasks:
            return (
                f"Hi {user.full_name.split()[0]}, you currently have no pending topics or tasks recorded. "
                "Add your subjects and syllabus topics in the **Subjects** page, then click **Auto-Generate Schedule** "
                "in the **Study Planner** to build a conflict-free timetable tailored to your daily availability "
                f"({user.daily_study_hours} hrs/day)."
            )
        hard_first = sorted(
            pending_topics,
            key=lambda t: {"hard": 0, "medium": 1, "easy": 2}.get(t.difficulty, 1),
        )[:3]
        recs = "\n".join(
            f"- **{t.title}** ({t.chapter_name}, {t.difficulty}, ~{t.estimated_minutes} min)"
            for t in hard_first
        )
        return (
            f"Based on your {user.daily_study_hours}h/day availability, here is a recommended study focus:\n\n"
            f"{recs or '- Focus on your upcoming assignments.'}\n\n"
            "Use the **Study Planner → Auto-Generate** button to automatically place these into conflict-free time blocks with 10-minute breaks."
        )

    if any(k in msg for k in ["exam", "test", "revision", "prepare"]):
        if not exams:
            return (
                "You have no upcoming examinations recorded yet. Add your exam dates in **Smart Exam Prep** "
                "so StudySync AI can prioritize those subjects and generate targeted revision sessions."
            )
        next_ex = exams[0]
        days_left = (next_ex.exam_date - date.today()).days
        return (
            f"Your next examination is **{next_ex.exam_name}** on **{next_ex.exam_date.isoformat()}** "
            f"({days_left} day(s) remaining).\n\n"
            "Recommended preparation plan:\n"
            "1. Review the syllabus topics listed for this exam.\n"
            "2. Use **Generate Revision Plan** in Smart Exam Prep to schedule 60-minute revision blocks.\n"
            "3. Complete practice questions and check off items in your exam checklist."
        )

    if any(k in msg for k in ["performance", "marks", "score", "grade", "analytics", "weak"]):
        if not results:
            return (
                "No examination results have been recorded yet. Add your scores in **Performance Analytics** "
                "to view subject averages, trends, strengths, and ridge-regression score estimates."
            )
        avg = round(sum(r.percentage for r in results) / len(results), 1)
        by_sub: dict[str, list[float]] = {}
        for r in results:
            by_sub.setdefault(r.subject_name, []).append(r.percentage)
        weakest = min(by_sub.items(), key=lambda kv: sum(kv[1]) / len(kv[1]))
        weak_avg = round(sum(weakest[1]) / len(weakest[1]), 1)
        return (
            f"Across **{len(results)}** recorded assessment(s), your overall average is **{avg}%**.\n\n"
            f"- Subject needing the most attention: **{weakest[0]}** (avg {weak_avg}%)\n"
            "- Tip: Visit **Learning Gaps** and **Performance Analytics** to target weak chapters with spaced repetition."
        )

    if any(k in msg for k in ["practice", "quiz", "question"]):
        topic_name = pending_topics[0].title if pending_topics else (subjects[0].name if subjects else "your current topic")
        return (
            f"Here are 3 active-recall practice prompts for **{topic_name}**:\n\n"
            f"1. Explain the core principle of *{topic_name}* in your own words without looking at notes.\n"
            f"2. What is one common mistake or edge case when applying *{topic_name}*?\n"
            f"3. Solve one timed problem related to *{topic_name}* and verify each step.\n\n"
            "Tip: Configure a `GEMINI_API_KEY` in the backend `.env` to unlock full generative Q&A and custom topic quizzes."
        )

    return (
        f"Hello {user.full_name.split()[0]}! I am StudySync AI Assistant (running in local smart-fallback mode).\n\n"
        "Here is what I can help you with right now based on your academic data:\n"
        f"- **Subjects & Topics**: {len(subjects)} subject(s), {len(pending_topics)} pending topic(s)\n"
        f"- **Pending Tasks**: {len(pending_tasks)} task(s)\n"
        f"- **Upcoming Exams**: {len(exams)} exam(s)\n\n"
        "Try asking me:\n"
        "- *\"Help me organize my study schedule\"*\n"
        "- *\"How should I prepare for my next exam?\"*\n"
        "- *\"Analyze my performance and weak subjects\"*\n"
        "- *\"Generate practice questions\"*\n"
        "- Or paste your study notes in the **Summarize Notes** box!"
    )


async def generate_assistant_reply(
    message: str,
    user: User,
    db: Session,
    notes_context: Optional[str] = None,
) -> tuple[str, str]:
    """
    Returns (reply_text, source) where source is 'gemini' or 'rule_based'.
    Falls back gracefully to rule-based intelligence if Gemini API key is missing or fails.
    """
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        return _rule_based_response(message, user, db, notes_context), "rule_based"

    student_context = _build_student_context(user, db)
    system_prompt = (
        "You are StudySync AI, a helpful, accurate educational study assistant. "
        "Use the student's real academic context below to give practical, concise, encouraging advice. "
        "Never fabricate exam scores or claim correlation proves causation.\n\n"
        f"STUDENT CONTEXT:\n{student_context}"
    )
    user_prompt = message
    if notes_context and notes_context.strip():
        user_prompt = f"{message}\n\nSTUDENT NOTES TO REFERENCE:\n{notes_context.strip()}"

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.GEMINI_MODEL}:generateContent?key={api_key}"
    )
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": f"{system_prompt}\n\nUSER REQUEST:\n{user_prompt}"}],
            }
        ],
        "generationConfig": {
            "temperature": 0.6,
            "maxOutputTokens": 900,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                text = "".join(p.get("text", "") for p in parts).strip()
                if text:
                    return text, "gemini"
    except Exception:
        pass

    return _rule_based_response(message, user, db, notes_context), "rule_based"

