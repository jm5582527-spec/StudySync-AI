from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, field_validator


# --- Auth & User Schemas ---
class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)
    confirm_password: str = Field(..., min_length=6, max_length=100)
    college_name: str = Field(default="", max_length=200)
    department: str = Field(default="", max_length=120)
    course: str = Field(default="", max_length=120)
    year_of_study: str = Field(default="", max_length=40)

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, info):
        if "password" in info.data and v != info.data["password"]:
            raise ValueError("Passwords do not match")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=6, max_length=100)
    confirm_password: str = Field(..., min_length=6, max_length=100)

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, info):
        if "new_password" in info.data and v != info.data["new_password"]:
            raise ValueError("Passwords do not match")
        return v


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    college_name: str
    department: str
    course: str
    year_of_study: str
    daily_study_hours: float
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    college_name: Optional[str] = Field(default=None, max_length=200)
    department: Optional[str] = Field(default=None, max_length=120)
    course: Optional[str] = Field(default=None, max_length=120)
    year_of_study: Optional[str] = Field(default=None, max_length=40)
    daily_study_hours: Optional[float] = Field(default=None, ge=0.5, le=16.0)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Subject & Topic Schemas ---
class SubjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    code: str = Field(default="", max_length=40)
    priority: str = Field(default="medium", pattern="^(high|medium|low)$")
    color: str = Field(default="#1746A2", max_length=20)
    description: str = Field(default="", max_length=1000)


class SubjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    code: Optional[str] = Field(default=None, max_length=40)
    priority: Optional[str] = Field(default=None, pattern="^(high|medium|low)$")
    color: Optional[str] = Field(default=None, max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)


class SubjectResponse(BaseModel):
    id: int
    user_id: int
    name: str
    code: str
    priority: str
    color: str
    description: str
    created_at: datetime
    total_chapters: int = 0
    total_topics: int = 0
    completed_topics: int = 0
    pending_topics: int = 0
    completion_percentage: float = 0.0

    model_config = {"from_attributes": True}


class TopicCreate(BaseModel):
    subject_id: int
    chapter_name: str = Field(..., min_length=1, max_length=150)
    title: str = Field(..., min_length=1, max_length=200)
    difficulty: str = Field(default="medium", pattern="^(easy|medium|hard)$")
    estimated_minutes: int = Field(default=45, ge=10, le=480)
    target_date: Optional[date] = None


class TopicUpdate(BaseModel):
    chapter_name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    difficulty: Optional[str] = Field(default=None, pattern="^(easy|medium|hard)$")
    estimated_minutes: Optional[int] = Field(default=None, ge=10, le=480)
    target_date: Optional[date] = None
    is_completed: Optional[bool] = None


class TopicResponse(BaseModel):
    id: int
    user_id: int
    subject_id: int
    chapter_name: str
    title: str
    difficulty: str
    estimated_minutes: int
    target_date: Optional[date]
    is_completed: bool
    completed_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Study Session & Planner Schemas ---
class StudySessionCreate(BaseModel):
    subject_id: Optional[int] = None
    topic_id: Optional[int] = None
    title: str = Field(..., min_length=1, max_length=200)
    session_type: str = Field(default="study", pattern="^(study|revision|practice|break)$")
    session_date: date
    start_time: str = Field(..., pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    end_time: str = Field(..., pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    notes: str = Field(default="", max_length=1000)


class StudySessionUpdate(BaseModel):
    subject_id: Optional[int] = None
    topic_id: Optional[int] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    session_type: Optional[str] = Field(default=None, pattern="^(study|revision|practice|break)$")
    session_date: Optional[date] = None
    start_time: Optional[str] = Field(default=None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    end_time: Optional[str] = Field(default=None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    status: Optional[str] = Field(default=None, pattern="^(planned|completed|missed)$")
    notes: Optional[str] = Field(default=None, max_length=1000)


class StudySessionResponse(BaseModel):
    id: int
    user_id: int
    subject_id: Optional[int]
    topic_id: Optional[int]
    title: str
    session_type: str
    session_date: date
    start_time: str
    end_time: str
    duration_minutes: int
    status: str
    notes: str
    is_auto_generated: bool
    created_at: datetime
    subject_name: Optional[str] = None
    subject_color: Optional[str] = None

    model_config = {"from_attributes": True}


class AutoGeneratePlanRequest(BaseModel):
    start_date: date
    days: int = Field(default=7, ge=1, le=30)
    daily_hours: Optional[float] = Field(default=None, ge=0.5, le=12.0)
    preferred_start_time: str = Field(default="09:00", pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    include_breaks: bool = True
    replace_existing_auto: bool = True


# --- Task Schemas ---
class TaskCreate(BaseModel):
    subject_id: Optional[int] = None
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(default="", max_length=2000)
    task_type: str = Field(
        default="Assignment",
        pattern="^(Assignment|Homework|Revision|Project|Practice|Other)$",
    )
    priority: str = Field(default="medium", pattern="^(high|medium|low)$")
    due_date: date
    estimated_minutes: int = Field(default=60, ge=5, le=1440)


class TaskUpdate(BaseModel):
    subject_id: Optional[int] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    task_type: Optional[str] = Field(
        default=None,
        pattern="^(Assignment|Homework|Revision|Project|Practice|Other)$",
    )
    priority: Optional[str] = Field(default=None, pattern="^(high|medium|low)$")
    due_date: Optional[date] = None
    estimated_minutes: Optional[int] = Field(default=None, ge=5, le=1440)
    status: Optional[str] = Field(default=None, pattern="^(pending|completed)$")


class TaskResponse(BaseModel):
    id: int
    user_id: int
    subject_id: Optional[int]
    title: str
    description: str
    task_type: str
    priority: str
    due_date: date
    estimated_minutes: int
    status: str
    completed_at: Optional[datetime]
    created_at: datetime
    subject_name: Optional[str] = None
    is_overdue: bool = False

    model_config = {"from_attributes": True}


# --- Examination Schemas ---
class ChecklistItem(BaseModel):
    item: str
    done: bool = False


class ExaminationCreate(BaseModel):
    subject_id: int
    exam_name: str = Field(..., min_length=1, max_length=180)
    exam_date: date
    exam_time: str = Field(default="09:00", max_length=20)
    syllabus_topics: str = Field(default="", max_length=2000)
    checklist: List[ChecklistItem] = Field(default_factory=list)
    preparation_status: str = Field(
        default="not_started", pattern="^(not_started|in_progress|ready)$"
    )


class ExaminationUpdate(BaseModel):
    subject_id: Optional[int] = None
    exam_name: Optional[str] = Field(default=None, min_length=1, max_length=180)
    exam_date: Optional[date] = None
    exam_time: Optional[str] = Field(default=None, max_length=20)
    syllabus_topics: Optional[str] = Field(default=None, max_length=2000)
    checklist: Optional[List[ChecklistItem]] = None
    preparation_status: Optional[str] = Field(
        default=None, pattern="^(not_started|in_progress|ready)$"
    )


class ExaminationResponse(BaseModel):
    id: int
    user_id: int
    subject_id: int
    exam_name: str
    exam_date: date
    exam_time: str
    syllabus_topics: str
    checklist: List[ChecklistItem] = []
    preparation_status: str
    created_at: datetime
    subject_name: Optional[str] = None
    days_remaining: int = 0

    model_config = {"from_attributes": True}


# --- Performance / Exam Result Schemas ---
class ExamResultCreate(BaseModel):
    subject_id: Optional[int] = None
    subject_name: str = Field(..., min_length=1, max_length=150)
    exam_name: str = Field(..., min_length=1, max_length=180)
    marks_obtained: float = Field(..., ge=0)
    max_marks: float = Field(..., gt=0)
    exam_date: date

    @field_validator("marks_obtained")
    @classmethod
    def check_marks_le_max(cls, v, info):
        # max_marks might be validated after, so check in endpoint or model_validator if needed
        return v


class ExamResultResponse(BaseModel):
    id: int
    user_id: int
    subject_id: Optional[int]
    subject_name: str
    exam_name: str
    marks_obtained: float
    max_marks: float
    percentage: float
    exam_date: date
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Goal Schemas ---
class StudyGoalCreate(BaseModel):
    subject_id: Optional[int] = None
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(default="", max_length=1000)
    target_value: float = Field(default=100.0, gt=0)
    current_value: float = Field(default=0.0, ge=0)
    unit: str = Field(default="%", max_length=30)
    target_date: date


class StudyGoalUpdate(BaseModel):
    subject_id: Optional[int] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    target_value: Optional[float] = Field(default=None, gt=0)
    current_value: Optional[float] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, max_length=30)
    target_date: Optional[date] = None
    is_completed: Optional[bool] = None


class StudyGoalResponse(BaseModel):
    id: int
    user_id: int
    subject_id: Optional[int]
    title: str
    description: str
    target_value: float
    current_value: float
    unit: str
    target_date: date
    is_completed: bool
    created_at: datetime
    progress_percentage: float = 0.0
    subject_name: Optional[str] = None

    model_config = {"from_attributes": True}


# --- Notification Schemas ---
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# --- AI Chat Schemas ---
class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    session_id: str = Field(default="default", max_length=80)
    notes_context: Optional[str] = Field(default=None, max_length=8000)


class ChatMessageResponse(BaseModel):
    id: int
    session_id: str
    role: str
    content: str
    source: str
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Admin Schemas ---
class AdminSetupRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    confirm_password: str = Field(..., min_length=8, max_length=100)

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, info):
        if "password" in info.data and v != info.data["password"]:
            raise ValueError("Passwords do not match")
        return v


class AdminStudentSummary(UserResponse):
    subjects_count: int = 0
    sessions_count: int = 0
    tasks_count: int = 0


class AdminProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    department: Optional[str] = Field(default=None, max_length=120)


class AdminPasswordChange(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=100)
    confirm_password: str = Field(..., min_length=8, max_length=100)

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, info):
        if "new_password" in info.data and v != info.data["new_password"]:
            raise ValueError("Passwords do not match")
        return v


class AdminUserStatusUpdate(BaseModel):
    is_active: bool


class AcademicCategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: str = Field(default="", max_length=500)


class AcademicCategoryResponse(BaseModel):
    id: int
    name: str
    description: str
    created_at: datetime

    model_config = {"from_attributes": True}
