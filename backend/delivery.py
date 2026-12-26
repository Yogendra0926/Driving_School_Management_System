"""Email mirror of inbox messages using Brevo Transactional API (with SMTP fallback).

Never sends external mail in demo mode.
"""

import smtplib
import ssl
from datetime import timedelta
from email.message import EmailMessage

import otp
from db import change, demo, engine, env, notices, now, sa, users
from email_templates import _layout


def _brevo_notice_email(message: str):
    sender = (env("BREVO_SENDER_NAME") or "Drivora").strip() or "Drivora"
    subject = f"{sender} – Driving School Notification"
    from html import escape

    body = (
        '<p style="margin:0;font-size:14px;line-height:1.65;color:#334155;">'
        f"{escape(message)}"
        "</p>"
    )
    html = _layout(
        sender,
        "Update from FirstGear Driving School",
        body,
        "Sign in to your Drivora dashboard to view lesson schedules, notifications, and updates.",
    )
    return subject, message, html


def mirror():
    brevo_ready = otp.configured()
    smtp_ready = all(env(k) for k in ["SMTP_HOST", "SMTP_USER", "EMAIL_FROM", "EMAIL_API_KEY"])
    if demo or (not brevo_ready and not smtp_ready):
        return
    with engine.connect() as c:
        batch = (
            c.execute(
                sa.select(notices, users.c.email, users.c.profile)
                .join(users, users.c.id == notices.c.user)
                .where(
                    notices.c.delivery.in_(["Local inbox", "Retry 1", "Retry 2"]),
                    notices.c.created >= now() - timedelta(days=1),
                    users.c.active,
                )
                .limit(30)
            )
            .mappings()
            .all()
        )
    for n in batch:
        if n["profile"].get("emailAlerts") is not True:
            status = "Local only"
        elif brevo_ready:
            subj, text, html = _brevo_notice_email(n["message"])
            ok = otp.send_email(n["email"], subj, text, html)
            status = (
                "Accepted by Brevo"
                if ok
                else {
                    "Local inbox": "Retry 1",
                    "Retry 1": "Retry 2",
                    "Retry 2": "Delivery failed",
                }[n["delivery"]]
            )
        else:
            msg = EmailMessage()
            msg["Subject"] = "Drivora · FirstGear update"
            msg["From"] = env("EMAIL_FROM")
            msg["To"] = n["email"]
            msg.set_content(n["message"])
            try:
                with smtplib.SMTP_SSL(
                    env("SMTP_HOST"),
                    int(env("SMTP_PORT", "465")),
                    context=ssl.create_default_context(),
                    timeout=6,
                ) as mail:
                    mail.login(env("SMTP_USER"), env("EMAIL_API_KEY"))
                    mail.send_message(msg)
                status = "Accepted by SMTP"
            except (OSError, smtplib.SMTPException):
                status = {
                    "Local inbox": "Retry 1",
                    "Retry 1": "Retry 2",
                    "Retry 2": "Delivery failed",
                }[n["delivery"]]
        with engine.begin() as c:
            change(c, notices, n["id"], delivery=status)
