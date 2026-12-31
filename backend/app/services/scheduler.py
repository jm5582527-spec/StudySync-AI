from datetime import date, datetime, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.models import Subject, Topic, Examination, StudySession, User


def time_to_minutes(t: str) -> int:
    h, m = map(int, t.split(":"))
    return h * 60 + m


def minutes_to_time(m: int) -> str:
    h = (m // 60) % 24
    mins = m % 60
    return f"{h:02d}:{mins:02d}"


def check_conflict(
    db: Session,
    user_id: int,
    session_date: date,
    start_time: str,
    end_time: str,
    exclude_session_id: Optional[int] = None,
) -> Optional[StudySession]:
    """Return an existing overlapping StudySession if one exists on the same date."""
    new_start = time_to_minutes(start_time)
    new_end = time_to_minutes(end_time)
    existing = (
        db.query(StudySession)
        .filter(StudySession.user_id == user_id, StudySession.session_date == session_date)
        .all()
    )
    for s in existing:
        if exclude_session_id is not None and s.id == exclude_session_id:
            continue
        s_start = time_to_minutes(s.start_time)
        s_end = time_to_minutes(s.end_time)
        if new_start < s_end and new_end > s_start:
            return s
    return None


def get_day_scheduled_minutes(
    db: Session,
    user_id: int,
    session_date: date,
    exclude_session_id: Optional[int] = None,
) -> int:
    sessions = (
        db.query(StudySession)
        .filter(
            StudySession.user_id == user_id,
            StudySession.session_date == session_date,
            StudySession.session_type != "break",
        )
        .all()
    )
    total = 0
    for s in sessions:
        if exclude_session_id is not None and s.id == exclude_session_id:
            continue
        total += s.duration_minutes
    return total


def generate_intelligent_schedule(
    db: Session,
    user: User,
    start_date: date,
    days: int = 7,
    daily_hours: Optional[float] = None,
    preferred_start_time: str = "09:00",
    include_breaks: bool = True,
    replace_existing_auto: bool = True,
) -> List[StudySession]:
    """
    Intelligent scheduling algorithm:
    - Scores pending topics by exam proximity, subject priority, topic difficulty, and target date.
    - Respects daily available study hours and avoids overlapping existing manual sessions.
    - Inserts 10-minute breaks between study blocks when enabled.
    """
    max_daily_minutes = int((daily_hours or user.daily_study_hours or 4.0) * 60)
    end_date = start_date + timedelta(days=days - 1)

    if replace_existing_auto:
        db.query(StudySession).filter(
            StudySession.user_id == user.id,
            StudySession.is_auto_generated.is_(True),
            StudySession.session_date >= start_date,
            StudySession.session_date <= end_date,
            StudySession.status == "planned",
        ).delete(synchronize_session=False)
        db.commit()

    subjects = db.query(Subject).filter(Subject.user_id == user.id).all()
    subject_map = {s.id: s for s in subjects}

    pending_topics = (
        db.query(Topic)
        .filter(Topic.user_id == user.id, Topic.is_completed.is_(False))
        .all()
    )

    upcoming_exams = (
        db.query(Examination)
        .filter(Examination.user_id == user.id, Examination.exam_date >= start_date)
        .all()
    )
    nearest_exam_by_subject: dict[int, int] = {}
    for ex in upcoming_exams:
        days_until = max(0, (ex.exam_date - start_date).days)
        if ex.subject_id not in nearest_exam_by_subject or days_until < nearest_exam_by_subject[ex.subject_id]:
            nearest_exam_by_subject[ex.subject_id] = days_until

    priority_weight = {"high": 30, "medium": 20, "low": 10}
    difficulty_weight = {"hard": 18, "medium": 12, "easy": 6}

    def topic_score(t: Topic) -> float:
        sub = subject_map.get(t.subject_id)
        score = priority_weight.get(sub.priority if sub else "medium", 20)
        score += difficulty_weight.get(t.difficulty, 12)
        if t.subject_id in nearest_exam_by_subject:
            days_left = nearest_exam_by_subject[t.subject_id]
            score += max(0, 60 - days_left * 3)
        if t.target_date:
            target_days = (t.target_date - start_date).days
            score += max(0, 30 - target_days * 2)
        return score

    ranked_topics = sorted(pending_topics, key=topic_score, reverse=True)

    # If no pending topics exist, create revision/practice blocks for subjects or upcoming exams
    work_queue: List[dict] = []
    for t in ranked_topics:
        sub = subject_map.get(t.subject_id)
        is_exam_soon = t.subject_id in nearest_exam_by_subject and nearest_exam_by_subject[t.subject_id] <= 7
        work_queue.append(
            {
                "subject_id": t.subject_id,
                "topic_id": t.id,
                "title": f"{sub.name}: {t.title}" if sub else t.title,
                "session_type": "revision" if is_exam_soon else "study",
                "duration": min(90, max(30, t.estimated_minutes)),
                "notes": f"Chapter: {t.chapter_name} | Difficulty: {t.difficulty}",
            }
        )

    if not work_queue and subjects:
        for s in subjects:
            work_queue.append(
                {
                    "subject_id": s.id,
                    "topic_id": None,
                    "title": f"{s.name}: Concept Review & Practice",
                    "session_type": "revision",
                    "duration": 60,
                    "notes": "Auto-scheduled subject review session",
                }
            )

    if not work_queue:
        return []

    created_sessions: List[StudySession] = []
    topic_idx = 0
    pref_start_min = time_to_minutes(preferred_start_time)

    for day_offset in range(days):
        current_date = start_date + timedelta(days=day_offset)
        existing_sessions = (
            db.query(StudySession)
            .filter(StudySession.user_id == user.id, StudySession.session_date == current_date)
            .all()
        )
        occupied = [
            (time_to_minutes(s.start_time), time_to_minutes(s.end_time)) for s in existing_sessions
        ]
        used_study_minutes = sum(
            s.duration_minutes for s in existing_sessions if s.session_type != "break"
        )

        cursor = pref_start_min
        end_of_day = 22 * 60  # Do not schedule past 22:00

        while used_study_minutes < max_daily_minutes and cursor < end_of_day and topic_idx < len(work_queue):
            item = work_queue[topic_idx]
            remaining_budget = max_daily_minutes - used_study_minutes
            dur = min(item["duration"], remaining_budget)
            if dur < 20:
                break

            # Find next non-overlapping slot starting at or after cursor
            slot_found = False
            while cursor + dur <= end_of_day:
                overlap = False
                for occ_s, occ_e in occupied:
                    if cursor < occ_e and (cursor + dur) > occ_s:
                        cursor = occ_e + 5
                        overlap = True
                        break
                if not overlap:
                    slot_found = True
                    break

            if not slot_found:
                break

            s_start = minutes_to_time(cursor)
            s_end = minutes_to_time(cursor + dur)
            new_session = StudySession(
                user_id=user.id,
                subject_id=item["subject_id"],
                topic_id=item["topic_id"],
                title=item["title"],
                session_type=item["session_type"],
                session_date=current_date,
                start_time=s_start,
                end_time=s_end,
                duration_minutes=dur,
                status="planned",
                notes=item["notes"],
                is_auto_generated=True,
            )
            db.add(new_session)
            created_sessions.append(new_session)
            occupied.append((cursor, cursor + dur))
            used_study_minutes += dur
            cursor += dur
            topic_idx += 1

            # Add a 10-minute study break if more budget remains
            if include_breaks and used_study_minutes < max_daily_minutes and topic_idx < len(work_queue):
                break_dur = 10
                if cursor + break_dur <= end_of_day:
                    conflict_break = any(
                        cursor < occ_e and (cursor + break_dur) > occ_s for occ_s, occ_e in occupied
                    )
                    if not conflict_break:
                        brk = StudySession(
                            user_id=user.id,
                            subject_id=None,
                            topic_id=None,
                            title="Short Study Break",
                            session_type="break",
                            session_date=current_date,
                            start_time=minutes_to_time(cursor),
                            end_time=minutes_to_time(cursor + break_dur),
                            duration_minutes=break_dur,
                            status="planned",
                            notes="Recommended rest interval to maintain focus",
                            is_auto_generated=True,
                        )
                        db.add(brk)
                        created_sessions.append(brk)
                        occupied.append((cursor, cursor + break_dur))
                        cursor += break_dur

        # Wrap around only if user has very few topics and wants multi-day revision
        if topic_idx >= len(work_queue) and day_offset < days - 1:
            break

    db.commit()
    for s in created_sessions:
        db.refresh(s)
    return created_sessions
