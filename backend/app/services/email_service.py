import html
import logging
from email.utils import formataddr, parseaddr
import httpx
from app.core.config import get_settings

logger = logging.getLogger(__name__)


def get_email_provider() -> str:
    settings = get_settings()
    if settings.RESEND_API_KEY.strip():
        return "resend"
    if settings.BREVO_API_KEY.strip():
        return "brevo"
    return "none"


def is_email_configured() -> bool:
    settings = get_settings()
    has_provider = bool(settings.RESEND_API_KEY.strip() or settings.BREVO_API_KEY.strip())
    return has_provider and bool(settings.EMAIL_FROM.strip())


def send_password_reset_email(to_email: str, full_name: str, raw_token: str) -> None:
    """Send a password-reset link over HTTPS using Resend or Brevo API."""
    settings = get_settings()
    if not is_email_configured():
        raise RuntimeError(
            "HTTPS email API is not configured. Set RESEND_API_KEY (or BREVO_API_KEY) and EMAIL_FROM."
        )

    provider = get_email_provider()
    _, from_addr = parseaddr(settings.EMAIL_FROM.strip())
    from_addr = from_addr or settings.EMAIL_FROM.strip()

    recipient = to_email.strip()
    recipient_name = full_name.strip() or "Student"
    safe_name = html.escape(recipient_name)
    frontend_base = settings.FRONTEND_URL.strip().rstrip("/")
    reset_link = f"{frontend_base}/reset-password?token={raw_token}"

    subject = "StudySync AI — Password Reset Request"
    text_body = (
        f"Hello {recipient_name},\n\n"
        "We received a request to reset your StudySync AI password.\n"
        f"Reset your password using this link (valid for 30 minutes):\n{reset_link}\n\n"
        "If you did not request this, you can safely ignore this email.\n"
    )
    html_body = f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #F4F7FC; border-radius: 16px;">
      <div style="background: #FFFFFF; padding: 28px; border-radius: 14px; border: 1px solid #E2E8F0;">
        <h2 style="color: #1746A2; margin-top: 0;">StudySync AI Password Reset</h2>
        <p style="color: #252B36; font-size: 14px;">Hello {safe_name},</p>
        <p style="color: #252B36; font-size: 14px;">
          We received a request to reset your StudySync AI account password. Click the button below to set a new password (valid for 30 minutes):
        </p>
        <p style="margin: 24px 0;">
          <a href="{reset_link}" style="background: #1746A2; color: #FFFFFF; padding: 12px 22px; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">
            Reset Password
          </a>
        </p>
        <p style="color: #64748B; font-size: 12px;">
          If the button does not work, copy and paste this link into your browser:<br/>
          <a href="{reset_link}" style="color: #1746A2;">{reset_link}</a>
        </p>
      </div>
    </div>
    """

    try:
        with httpx.Client(timeout=15.0) as client:
            if provider == "resend":
                resp = client.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {settings.RESEND_API_KEY.strip()}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": formataddr(("StudySync AI", from_addr)),
                        "to": [recipient],
                        "subject": subject,
                        "html": html_body,
                        "text": text_body,
                    },
                )
            else:
                resp = client.post(
                    "https://api.brevo.com/v3/smtp/email",
                    headers={
                        "api-key": settings.BREVO_API_KEY.strip(),
                        "Content-Type": "application/json",
                    },
                    json={
                        "sender": {"name": "StudySync AI", "email": from_addr},
                        "to": [{"email": recipient, "name": recipient_name}],
                        "subject": subject,
                        "htmlContent": html_body,
                        "textContent": text_body,
                    },
                )

        if resp.status_code >= 400:
            logger.error(
                "HTTPS email API (%s) rejected request with status=%s",
                provider,
                resp.status_code,
            )
            resp.raise_for_status()
    except httpx.HTTPError as exc:
        logger.error(
            "HTTPS email API (%s) delivery error (%s)",
            provider,
            type(exc).__name__,
        )
        raise
