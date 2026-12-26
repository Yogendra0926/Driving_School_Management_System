"""Centralized Brevo transactional email and OTP service.

Call database helpers under the existing school transaction lock (`lock(c)`).
Never log API keys, OTP codes, passwords, or reset tokens.
"""

import hmac
import json
import logging
import re
import secrets
import time
from datetime import timedelta
from zoneinfo import ZoneInfo

import httpx

from db import add, change, check, email_otps, engine, env, one, secret
from db import utc_now as now
from email_templates import (
    password_changed_email,
    password_reset_otp_email,
    registration_otp_email,
)

TTL = 300
COOLDOWN = 60
ATTEMPTS = 5
INVALID = "Invalid or expired code. Check your email or request a new code."
UNAVAILABLE = "We couldn't send the email. Please try again later."
BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email"
RETRY_STATUSES = {429, 500, 502, 503, 504}
RETRY_DELAYS = (0.3, 0.8)
logger = logging.getLogger(__name__)


def otp_length() -> int:
    try:
        return max(4, min(10, int(env("OTP_LENGTH", "6"))))
    except ValueError:
        return 6


def otp_ttl() -> int:
    try:
        return max(60, int(env("OTP_EXPIRY_MINUTES", "5")) * 60)
    except ValueError:
        return TTL


def otp_cooldown() -> int:
    try:
        return max(1, int(env("OTP_RESEND_COOLDOWN_SECONDS", "60")))
    except ValueError:
        return COOLDOWN


def otp_max_attempts() -> int:
    try:
        return max(1, int(env("OTP_MAX_ATTEMPTS", "5")))
    except ValueError:
        return ATTEMPTS


def reset_token_ttl() -> int:
    try:
        return max(60, int(env("RESET_TOKEN_EXPIRY_MINUTES", "10")) * 60)
    except ValueError:
        return 600


def normalize(email: str) -> str:
    email = email.strip().lower()
    check(
        re.fullmatch(r"[a-z0-9_+.'%-]+@[a-z0-9.-]+\.[a-z]{2,63}", email)
        and ".." not in email
        and len(email) <= 160,
        "Enter a valid email address.",
        422,
    )
    return email


def mask_email(email: str) -> str:
    normalized = email.strip().lower()
    if "@" not in normalized:
        return "***"
    local, domain = normalized.split("@", 1)
    if len(local) <= 2:
        masked_local = local[0] + "*" * max(1, len(local) - 1)
    else:
        masked_local = local[0] + "*" * min(5, len(local) - 2) + local[-1]
    return f"{masked_local}@{domain}"


def configured() -> bool:
    return all(env(k, "").strip() for k in ("BREVO_API_KEY", "BREVO_SENDER_EMAIL"))


def _sender_name() -> str:
    return (env("BREVO_SENDER_NAME") or "Drivora").strip() or "Drivora"


def _token(email: str, purpose: str, salt: str, code: str, binding) -> str:
    # Bind a code to the exact signup form or to the current account/password hash.
    data = json.dumps(["email-otp-v1", email, purpose, salt, code, binding], sort_keys=True)
    return hmac.digest(secret.encode(), data.encode(), "sha256").hex()


def _record(c, email: str, purpose: str):
    return one(c, email_otps, email_otps.c.email == email, email_otps.c.purpose == purpose)


def clear(c, email: str, purpose: str) -> None:
    c.execute(
        email_otps.delete().where(email_otps.c.email == email, email_otps.c.purpose == purpose)
    )


def create(c, email: str, purpose: str, binding, user_id=None):
    stamp = now()
    cooldown_s = otp_cooldown()
    ttl_s = otp_ttl()
    length = otp_length()
    max_attempts = otp_max_attempts()

    c.execute(email_otps.delete().where(email_otps.c.expires <= stamp))
    previous = _record(c, email, purpose)
    if previous and previous["sent"] + timedelta(seconds=cooldown_s) > stamp:
        return None
    resend_count = (previous.get("resend_count") or 0) + 1 if previous else 0
    upper = 10**length
    code = f"{secrets.randbelow(upper):0{length}d}"
    salt = secrets.token_hex(16)
    clear(c, email, purpose)
    add(
        c,
        email_otps,
        email=email,
        purpose=purpose,
        salt=salt,
        token=_token(email, purpose, salt, code, binding),
        attempts=max_attempts,
        sent=stamp,
        expires=stamp + timedelta(seconds=ttl_s),
        user_id=user_id,
        used_at=None,
        resend_count=resend_count,
    )
    return code, salt


def consume(c, email: str, purpose: str, code: str, binding) -> bool:
    """Return False on failure so the caller commits the failed attempt before raising."""
    record = _record(c, email, purpose)
    if (
        not record
        or record.get("used_at") is not None
        or not record["attempts"]
        or record["expires"] <= now()
    ):
        return False
    candidate = _token(email, purpose, record["salt"], code, binding)
    if not hmac.compare_digest(record["token"], candidate):
        change(c, email_otps, record["id"], attempts=record["attempts"] - 1)
        return False
    deleted = c.execute(
        email_otps.delete().where(
            email_otps.c.id == record["id"],
            email_otps.c.salt == record["salt"],
            email_otps.c.used_at.is_(None),
        )
    )
    return deleted.rowcount == 1


def send_email(to_email: str, subject: str, text_content: str, html_content: str = "") -> bool:
    if not configured():
        return False
    sender = _sender_name()
    payload = {
        "sender": {"email": env("BREVO_SENDER_EMAIL").strip(), "name": sender},
        "to": [{"email": to_email}],
        "subject": subject,
        "textContent": text_content,
    }
    if html_content:
        payload["htmlContent"] = html_content
    headers = {
        "api-key": env("BREVO_API_KEY").strip(),
        "accept": "application/json",
        "content-type": "application/json",
    }
    attempts = len(RETRY_DELAYS) + 1
    for attempt in range(attempts):
        try:
            response = httpx.post(
                BREVO_ENDPOINT,
                headers=headers,
                json=payload,
                timeout=8.0,
                follow_redirects=False,
            )
            if response.status_code in (200, 201, 202):
                return True
            if response.status_code in RETRY_STATUSES and attempt < len(RETRY_DELAYS):
                logger.warning(
                    "Brevo transient rejection (HTTP %s), retrying attempt %d",
                    response.status_code,
                    attempt + 2,
                )
                time.sleep(RETRY_DELAYS[attempt])
                continue
            logger.warning("Brevo rejected transactional email (HTTP %s)", response.status_code)
            return False
        except (httpx.TimeoutException, httpx.TransportError):
            if attempt < len(RETRY_DELAYS):
                logger.warning(
                    "Brevo transport/timeout error, retrying attempt %d",
                    attempt + 2,
                )
                time.sleep(RETRY_DELAYS[attempt])
                continue
            logger.warning("Brevo email delivery failed after retries")
            return False
        except httpx.HTTPError:
            logger.warning("Brevo email delivery failed")
            return False
    return False


async def send_email_async(
    to_email: str, subject: str, text_content: str, html_content: str = ""
) -> bool:
    if not configured():
        return False
    import asyncio

    sender = _sender_name()
    payload = {
        "sender": {"email": env("BREVO_SENDER_EMAIL").strip(), "name": sender},
        "to": [{"email": to_email}],
        "subject": subject,
        "textContent": text_content,
    }
    if html_content:
        payload["htmlContent"] = html_content
    headers = {
        "api-key": env("BREVO_API_KEY").strip(),
        "accept": "application/json",
        "content-type": "application/json",
    }
    async with httpx.AsyncClient(timeout=8.0, follow_redirects=False) as client:
        for attempt in range(len(RETRY_DELAYS) + 1):
            try:
                response = await client.post(BREVO_ENDPOINT, headers=headers, json=payload)
                if response.status_code in (200, 201, 202):
                    return True
                if response.status_code in RETRY_STATUSES and attempt < len(RETRY_DELAYS):
                    await asyncio.sleep(RETRY_DELAYS[attempt])
                    continue
                logger.warning("Brevo rejected async email (HTTP %s)", response.status_code)
                return False
            except (httpx.TimeoutException, httpx.TransportError):
                if attempt < len(RETRY_DELAYS):
                    await asyncio.sleep(RETRY_DELAYS[attempt])
                    continue
                logger.warning("Brevo async email delivery failed after retries")
                return False
            except httpx.HTTPError:
                logger.warning("Brevo async email delivery failed")
                return False
    return False


def send(email: str, purpose: str, code: str) -> bool:
    sender = _sender_name()
    expiry_minutes = max(1, otp_ttl() // 60)
    if purpose == "register":
        subject, text_content, html_content = registration_otp_email(code, expiry_minutes, sender)
    else:
        subject, text_content, html_content = password_reset_otp_email(code, expiry_minutes, sender)
    return send_email(email, subject, text_content, html_content)


def send_password_changed(email: str, changed_at_utc) -> bool:
    if not configured():
        return False
    sender = _sender_name()
    try:
        utc_aware = changed_at_utc.replace(tzinfo=ZoneInfo("UTC"))
        ist_aware = utc_aware.astimezone(ZoneInfo("Asia/Kolkata"))
        display = f"{utc_aware:%d %b %Y, %H:%M UTC} ({ist_aware:%H:%M IST})"
    except Exception:
        display = str(changed_at_utc) + " UTC"
    subject, text_content, html_content = password_changed_email(display, sender)
    return send_email(email, subject, text_content, html_content)


def deliver(email: str, purpose: str, challenge) -> bool:
    # No database locks during network I/O. A late failure cannot remove a newer code.
    code, salt = challenge
    if send(email, purpose, code):
        return True
    with engine.begin() as c:
        c.execute(
            email_otps.delete().where(
                email_otps.c.email == email,
                email_otps.c.purpose == purpose,
                email_otps.c.salt == salt,
            )
        )
    return False
