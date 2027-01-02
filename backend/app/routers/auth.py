from datetime import datetime, timedelta, timezone
import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings
from app.database import get_db

settings = get_settings()
from app.models.models import User, Notification
from app.schemas.schemas import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)
from app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    generate_reset_token,
    hash_reset_token,
    get_current_user,
)
from app.services.email_service import is_email_configured, send_password_reset_email

router = APIRouter(prefix="/auth", tags=["Authentication"])
limiter = Limiter(key_func=get_remote_address)


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def register_student(request: Request, payload: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower().strip(),
        hashed_password=hash_password(payload.password),
        role="student",
        college_name=payload.college_name.strip(),
        department=payload.department.strip(),
        course=payload.course.strip(),
        year_of_study=payload.year_of_study.strip(),
        daily_study_hours=4.0,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    welcome_notif = Notification(
        user_id=user.id,
        title="Welcome to StudySync AI",
        message="Start by adding your subjects and topics, then generate your personalized study plan.",
        notification_type="system",
    )
    db.add(welcome_notif)
    db.commit()

    access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=access_token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=TokenResponse)
@limiter.limit("20/minute")
def login(request: Request, payload: UserLogin, db: Session = Depends(get_db)):
    clean_email = payload.email.lower().strip()
    user = db.query(User).filter(func.lower(User.email) == clean_email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact an administrator.",
        )

    access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=access_token, user=UserResponse.model_validate(user))


@router.post("/admin-login", response_model=TokenResponse)
@limiter.limit("15/minute")
def admin_login(request: Request, payload: UserLogin, db: Session = Depends(get_db)):
    """Dedicated administrator login using only the authorized admin configured in the backend."""
    req_email = payload.email.lower().strip()
    authorized_email = (settings.ADMIN_EMAIL or "").strip().lower()
    if authorized_email and req_email != authorized_email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only the authorized administrator account may sign in.",
        )

    user = db.query(User).filter(User.email == req_email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator credentials.",
        )
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Administrator account required.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator account is inactive.",
        )

    access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=access_token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/forgot-password")
@limiter.limit("20/minute")
def forgot_password(request: Request, payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Initiate a secure password recovery flow via Resend HTTPS Email API.
    Never exposes reset tokens or whether an email exists in the response.
    """
    if not is_email_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Email delivery is not configured on the server. "
                "Set RESEND_API_KEY and EMAIL_FROM."
            ),
        )

    clean_email = payload.email.lower().strip()
    user = db.query(User).filter(func.lower(User.email) == clean_email).first()
    if user and user.is_active:
        raw_token, hashed_token = generate_reset_token()
        user.reset_token_hash = hashed_token
        user.reset_token_expires = datetime.now(timezone.utc) + timedelta(minutes=30)
        db.commit()
        try:
            send_password_reset_email(user.email, user.full_name, raw_token)
        except httpx.HTTPStatusError as exc:
            user.reset_token_hash = None
            user.reset_token_expires = None
            db.commit()
            provider_msg = ""
            try:
                data = exc.response.json()
                if isinstance(data, dict) and isinstance(data.get("message"), str):
                    provider_msg = f" ({data['message']})"
            except Exception:
                pass
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=(
                    f"Email provider rejected the request (HTTP {exc.response.status_code}){provider_msg}. "
                    "Verify RESEND_API_KEY and that EMAIL_FROM uses a domain verified in Resend."
                ),
            )
        except Exception:
            user.reset_token_hash = None
            user.reset_token_expires = None
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to reach email delivery service. Please try again shortly.",
            )

    return {
        "message": (
            "If an account with that email exists, a password reset link has been sent "
            "to your registered email address."
        )
    }


@router.post("/reset-password")
@limiter.limit("20/minute")
def reset_password(request: Request, payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    hashed = hash_reset_token(payload.token.strip())
    now = datetime.now(timezone.utc)
    user = (
        db.query(User)
        .filter(
            User.reset_token_hash == hashed,
            User.reset_token_expires.isnot(None),
        )
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    expires = user.reset_token_expires
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    user.hashed_password = hash_password(payload.new_password)
    user.reset_token_hash = None
    user.reset_token_expires = None
    db.commit()
    return {"message": "Password has been reset successfully."}
