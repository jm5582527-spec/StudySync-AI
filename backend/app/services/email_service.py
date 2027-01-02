import html
import logging
import smtplib
from email.message import EmailMessage
from email.utils import formataddr, parseaddr
from app.core.config import get_settings

logger = logging.getLogger(__name__)


def is_smtp_configured() -> bool:
    settings = get_settings()
    return bool(
        settings.SMTP_HOST.strip()
        and settings.SMTP_USER.strip()
        and settings.SMTP_PASSWORD.strip()
    )


def _normalize_smtp_password(host: str, raw_password: str) -> str:
    pw = raw_password.strip()
    # Google displays 16-char Gmail App Passwords in 4-char space-separated groups
    if "gmail.com" in host.lower() or "googlemail.com" in host.lower():
        pw = pw.replace(" ", "")
    return pw


def send_password_reset_email(to_email: str, full_name: str, raw_token: str) -> None:
    """Send a secure password-reset link via configured SMTP server to any registered recipient."""
    settings = get_settings()
    if not is_smtp_configured():
        raise RuntimeError("SMTP email provider is not configured.")

    host = settings.SMTP_HOST.strip()
    port = int(settings.SMTP_PORT)
    smtp_user = settings.SMTP_USER.strip()
    smtp_password = _normalize_smtp_password(host, settings.SMTP_PASSWORD)

    raw_from = settings.SMTP_FROM_EMAIL.strip() or smtp_user
    _, from_addr = parseaddr(raw_from)
    from_addr = from_addr or smtp_user

    recipient = to_email.strip()
    safe_name = html.escape(full_name.strip() or "Student")
    frontend_base = settings.FRONTEND_URL.strip().rstrip("/")
    reset_link = f"{frontend_base}/reset-password?token={raw_token}"

    msg = EmailMessage()
    msg["Subject"] = "StudySync AI — Password Reset Request"
    msg["From"] = formataddr(("StudySync AI", from_addr))
    msg["To"] = recipient

    text_body = (
        f"Hello {full_name.strip() or 'Student'},\n\n"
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
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=15) as server:
                server.ehlo()
                server.login(smtp_user, smtp_password)
                server.send_message(msg, from_addr=from_addr, to_addrs=[recipient])
        else:
            with smtplib.SMTP(host, port, timeout=15) as server:
                server.ehlo()
                if settings.SMTP_USE_TLS or port == 587:
                    server.starttls()
                    server.ehlo()
                server.login(smtp_user, smtp_password)
                server.send_message(msg, from_addr=from_addr, to_addrs=[recipient])
    except smtplib.SMTPAuthenticationError as exc:
        logger.error("SMTP authentication failed on %s:%s (code=%s)", host, port, exc.smtp_code)
        raise
    except smtplib.SMTPException as exc:
        logger.error("SMTP error on %s:%s (%s)", host, port, type(exc).__name__)
        raise
    except Exception as exc:
        logger.error("SMTP connection failure on %s:%s (%s)", host, port, type(exc).__name__)
        raise
