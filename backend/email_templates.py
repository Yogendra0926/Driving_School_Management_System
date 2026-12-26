"""Responsive HTML and plain-text transactional email templates for Drivora."""

from html import escape


def _layout(sender_name: str, heading: str, body_html: str, footer_note: str) -> str:
    safe_brand = escape(sender_name)
    safe_heading = escape(heading)
    safe_footer = escape(footer_note)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{safe_heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f8fd;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,Arial,sans-serif;color:#101e39;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f5f8fd;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e0e7f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#2159e8 0%,#1346ca 100%);padding:24px 32px;">
              <div style="font-size:22px;font-weight:800;letter-spacing:-0.03em;color:#ffffff;">{safe_brand}</div>
              <div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#dbe7ff;margin-top:4px;">FirstGear Driving School · Pune</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#101e39;">{safe_heading}</h1>
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background-color:#f5f8fd;border-top:1px solid #e0e7f0;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#5b6b84;">{safe_footer}</p>
              <p style="margin:8px 0 0 0;font-size:11px;color:#7a8aa3;">&copy; {safe_brand} · FirstGear Driving School, Pune. Automated security message — please do not reply.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def _otp_box(code: str, expiry_minutes: int) -> str:
    safe_code = escape(code)
    return f"""
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0;">
  <tr>
    <td align="center" style="background-color:#ecf3ff;border:1px solid #c9ddff;border-radius:12px;padding:22px 16px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#2159e8;margin-bottom:8px;">One-Time Verification Code</div>
      <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:34px;font-weight:800;letter-spacing:0.32em;color:#101e39;padding-left:0.32em;">{safe_code}</div>
      <div style="font-size:12px;color:#5b6b84;margin-top:10px;">Expires in <strong>{expiry_minutes} minutes</strong> · Single-use only</div>
    </td>
  </tr>
</table>"""


def registration_otp_email(code: str, expiry_minutes: int = 5, sender_name: str = "Drivora"):
    subject = f"{sender_name} – Verify Your Email Address"
    text = (
        f"Welcome to {sender_name}!\n\n"
        f"Your email verification code is: {code}\n\n"
        f"This code expires in {expiry_minutes} minutes and can only be used once.\n"
        "For your security, do not share this code with anyone.\n\n"
        "If you did not create an account, you can safely ignore this email."
    )
    body = f"""
<p style="margin:0 0 12px 0;font-size:14px;line-height:1.65;color:#334155;">
  Welcome to <strong>{escape(sender_name)}</strong>! Please enter the verification code below to confirm your email address and activate your learner account.
</p>
{_otp_box(code, expiry_minutes)}
<div style="background-color:#fff8eb;border-left:3px solid #d97706;padding:12px 14px;border-radius:6px;margin-top:16px;">
  <p style="margin:0;font-size:12px;line-height:1.6;color:#78350f;">
    <strong>Security notice:</strong> Never share this verification code with anyone. {escape(sender_name)} staff will never ask you for it.
  </p>
</div>"""
    html = _layout(
        sender_name,
        "Verify your email address",
        body,
        "If you did not request this registration, no account has been created and you can safely ignore this email.",
    )
    return subject, text, html


def password_reset_otp_email(code: str, expiry_minutes: int = 5, sender_name: str = "Drivora"):
    subject = f"{sender_name} – Password Reset Verification Code"
    text = (
        f"We received a request to reset your {sender_name} account password.\n\n"
        f"Your password reset verification code is: {code}\n\n"
        f"This code expires in {expiry_minutes} minutes and can only be used once.\n"
        "For your security, do not share this code with anyone.\n\n"
        "If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged."
    )
    body = f"""
<p style="margin:0 0 12px 0;font-size:14px;line-height:1.65;color:#334155;">
  We received a request to reset the password for your <strong>{escape(sender_name)}</strong> account. Use the verification code below to continue.
</p>
{_otp_box(code, expiry_minutes)}
<div style="background-color:#fff8eb;border-left:3px solid #d97706;padding:12px 14px;border-radius:6px;margin-top:16px;">
  <p style="margin:0;font-size:12px;line-height:1.6;color:#78350f;">
    <strong>Didn&apos;t request this?</strong> You can safely ignore this email. Your account remains secure and your password has not been changed. Do not share this code with anyone.
  </p>
</div>"""
    html = _layout(
        sender_name,
        "Reset your password",
        body,
        "If you suspect unauthorized activity on your account, contact the FirstGear Driving School office immediately.",
    )
    return subject, text, html


def password_changed_email(changed_at_display: str, sender_name: str = "Drivora"):
    subject = f"{sender_name} – Your Password Has Been Changed"
    safe_time = escape(changed_at_display)
    text = (
        f"Your {sender_name} account password was successfully changed.\n\n"
        f"Date and time: {changed_at_display}\n\n"
        "All previous active sessions have been signed out for your security.\n\n"
        "If you did not make this change, please contact FirstGear Driving School support immediately to secure your account."
    )
    body = f"""
<p style="margin:0 0 14px 0;font-size:14px;line-height:1.65;color:#334155;">
  This is a confirmation that the password for your <strong>{escape(sender_name)}</strong> account has been changed successfully.
</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;">
  <tr>
    <td style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:16px 20px;">
      <div style="font-size:12px;font-weight:700;color:#047857;text-transform:uppercase;letter-spacing:0.08em;">Password Updated</div>
      <div style="font-size:14px;font-weight:600;color:#064e3b;margin-top:6px;">{safe_time}</div>
      <div style="font-size:12px;color:#065f46;margin-top:6px;">All previous signed-in devices and sessions have been logged out.</div>
    </td>
  </tr>
</table>
<div style="background-color:#fef2f2;border-left:3px solid #dc2626;padding:12px 14px;border-radius:6px;margin-top:16px;">
  <p style="margin:0;font-size:12px;line-height:1.6;color:#7f1d1d;">
    <strong>Wasn&apos;t you?</strong> Contact FirstGear Driving School support immediately so we can secure your account and review recent activity.
  </p>
</div>"""
    html = _layout(
        sender_name,
        "Your password was changed",
        body,
        "For your protection, we never include your password in emails.",
    )
    return subject, text, html
