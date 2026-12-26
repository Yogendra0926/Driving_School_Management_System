"""Three-stage single-use password recovery via email OTP or verified school handoff."""

import hmac
import secrets
from datetime import timedelta

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, Field

import otp
from auth import current, digest, hasher, limit
from db import (
    add,
    change,
    check,
    demo,
    engine,
    lock,
    log,
    notify,
    now,
    one,
    password_reset_tokens,
    resets,
    rows,
    secret,
    sessions,
    users,
    utc_now,
)

router = APIRouter(prefix="/api", tags=["Auth"])
auth_router = APIRouter(prefix="/api/auth", tags=["Auth"])

GENERIC_FORGOT_MESSAGE = (
    "If an account exists with this email address, a verification code has been sent."
)


class RequestCode(BaseModel):
    email: str = Field(min_length=3, max_length=160)


class VerifyResetOTP(RequestCode):
    code: str = Field(min_length=4, max_length=10, pattern=r"^[0-9]+$")


class Reset(RequestCode):
    code: str = Field(default="", max_length=64)
    reset_token: str = Field(default="", max_length=160)
    password: str = Field(min_length=10, max_length=128)
    confirm_password: str | None = Field(default=None, max_length=128)


def _hash_reset_token(raw_token: str) -> str:
    return hmac.digest(secret.encode(), f"reset-token-v1:{raw_token}".encode(), "sha256").hex()


def issue_code(c, uid):
    otp.clear(c, one(c, users, users.c.id == uid)["email"], "reset")
    code = secrets.token_hex(8)
    c.execute(resets.delete().where(resets.c.user == uid))
    c.execute(password_reset_tokens.delete().where(password_reset_tokens.c.user_id == uid))
    add(c, resets, user=uid, token=digest(code), expires=now() + timedelta(minutes=15))
    return code


def reset_binding(person):
    return [person["id"], person["password"]]


def send_reset(email):
    # Process the entire lookup after the response so delivery time cannot reveal membership.
    with engine.begin() as c:
        lock(c)
        person = one(c, users, users.c.email == email, users.c.active)
        if not person:
            return
        uid = person["id"]
        # Always deliver to the stored address, even under case-insensitive DB collations.
        target = person["email"].strip().lower()
        if not otp.configured():
            if demo:
                for owner in rows(c, users, users.c.role == "Owner", users.c.active):
                    notify(
                        c,
                        owner["id"],
                        f"Password help requested for account #{uid}. Verify identity before issuing a code.",
                    )
            return
        challenge = otp.create(c, target, "reset", reset_binding(person), user_id=uid)
        if not challenge:
            return
        c.execute(resets.delete().where(resets.c.user == uid))
        c.execute(password_reset_tokens.delete().where(password_reset_tokens.c.user_id == uid))
        log(c, None, "password.request", uid)
    otp.deliver(target, "reset", challenge)


def _request_reset_code(r: Request, p: RequestCode, tasks: BackgroundTasks):
    client_host = r.client.host if r.client else "unknown"
    email = otp.normalize(p.email)
    limit("forgot:" + client_host, 8)
    limit("forgot-account:" + digest(email), 5)
    enabled = otp.configured()
    check(enabled or demo, otp.UNAVAILABLE, 503)
    tasks.add_task(send_reset, email)
    if not enabled:
        return {"delivery": "office", "message": GENERIC_FORGOT_MESSAGE}
    return {
        "delivery": "email",
        "expires_in": otp.otp_ttl(),
        "resend_after": otp.otp_cooldown(),
        "masked_email": otp.mask_email(email),
        "message": GENERIC_FORGOT_MESSAGE,
    }


@router.post("/forgot-password")
@auth_router.post("/forgot-password")
def request_code(r: Request, p: RequestCode, tasks: BackgroundTasks):
    return _request_reset_code(r, p, tasks)


@router.post("/resend-reset-otp")
@auth_router.post("/resend-reset-otp")
def resend_reset_otp(r: Request, p: RequestCode, tasks: BackgroundTasks):
    return _request_reset_code(r, p, tasks)


@router.post("/verify-reset-otp")
@auth_router.post("/verify-reset-otp")
def verify_reset_otp(r: Request, p: VerifyResetOTP):
    client_host = r.client.host if r.client else "unknown"
    limit("verify-reset:" + client_host, 15)
    email = otp.normalize(p.email)
    limit("verify-reset-account:" + digest(email), 15)
    code = p.code.strip()
    token_ttl = otp.reset_token_ttl()
    with engine.begin() as c:
        lock(c)
        person = one(c, users, users.c.email == email, users.c.active)
        if person and otp.consume(c, email, "reset", code, reset_binding(person)):
            uid = person["id"]
            stamp = utc_now()
            raw_token = secrets.token_urlsafe(32)
            # Invalidate any earlier unused reset tokens for this user.
            c.execute(password_reset_tokens.delete().where(password_reset_tokens.c.user_id == uid))
            add(
                c,
                password_reset_tokens,
                user_id=uid,
                email=email,
                token_hash=_hash_reset_token(raw_token),
                created_at=stamp,
                expires_at=stamp + timedelta(seconds=token_ttl),
                used_at=None,
            )
            log(c, uid, "password.otp_verified", uid)
            return {
                "verified": True,
                "reset_token": raw_token,
                "expires_in": token_ttl,
                "masked_email": otp.mask_email(email),
            }
    raise HTTPException(400, otp.INVALID)


@router.post("/recovery-code/{uid}")
def staff_code(r: Request, uid: int):
    with engine.begin() as c:
        lock(c)
        owner = current(c, r)
        check(owner["role"] == "Owner")
        check(one(c, users, users.c.id == uid, users.c.active), "Inactive or missing account", 404)
        limit(f"issue:{owner['id']}", 10)
        log(c, owner["id"], "password.code", uid)
        return {"code": issue_code(c, uid)}


@router.post("/reset-password")
@auth_router.post("/reset-password")
def reset(r: Request, p: Reset, tasks: BackgroundTasks):
    client_host = r.client.host if r.client else "unknown"
    limit("reset:" + client_host, 10)
    if p.confirm_password is not None:
        check(p.password == p.confirm_password, "Passwords do not match.", 422)
    email = otp.normalize(p.email)
    code = p.code.strip()
    raw_token = p.reset_token.strip()
    target_email = None
    changed_at = None

    with engine.begin() as c:
        lock(c)
        person = one(c, users, users.c.email == email, users.c.active)
        valid = False
        token_row = None

        if person and raw_token:
            token_hash = _hash_reset_token(raw_token)
            token_row = one(
                c,
                password_reset_tokens,
                password_reset_tokens.c.token_hash == token_hash,
                password_reset_tokens.c.user_id == person["id"],
                password_reset_tokens.c.email == email,
                password_reset_tokens.c.used_at.is_(None),
                password_reset_tokens.c.expires_at > utc_now(),
            )
            valid = bool(token_row)
        elif person and code and code.isascii() and code.isdigit() and 4 <= len(code) <= 10:
            # Backward-compatible server-side verification for direct OTP submission.
            valid = otp.consume(c, email, "reset", code, reset_binding(person))
        elif person and len(code) == 16:
            # Existing office-issued codes are separate, high-entropy, single-use tokens.
            valid = bool(
                one(
                    c,
                    resets,
                    resets.c.user == person["id"],
                    resets.c.token == digest(code),
                    resets.c.expires > now(),
                )
            )

        if valid:
            uid = person["id"]
            changed_at = utc_now()
            if token_row:
                claimed = c.execute(
                    password_reset_tokens.update()
                    .where(
                        password_reset_tokens.c.id == token_row["id"],
                        password_reset_tokens.c.used_at.is_(None),
                    )
                    .values(used_at=changed_at)
                )
                if claimed.rowcount != 1:
                    raise HTTPException(400, otp.INVALID)
            target_email = person["email"].strip().lower()
            change(
                c,
                users,
                uid,
                password=hasher.hash(p.password),
                password_changed_at=changed_at,
            )
            # Invalidate all remaining reset tokens, OTPs, office codes, and active sessions.
            c.execute(
                password_reset_tokens.delete().where(
                    password_reset_tokens.c.user_id == uid,
                    password_reset_tokens.c.used_at.is_(None),
                )
            )
            otp.clear(c, email, "reset")
            for table in (sessions, resets):
                c.execute(table.delete().where(table.c.user == uid))
            log(c, uid, "password.reset", uid)
            notify(c, uid, "Your password was changed. All previous sessions were signed out.")

    if target_email and changed_at:
        if otp.configured():
            tasks.add_task(otp.send_password_changed, target_email, changed_at)
        return {"ok": True, "message": "Your password has been changed successfully."}

    raise HTTPException(400, otp.INVALID)


if __name__ == "__main__":
    with engine.begin() as c:
        lock(c)
        owner = one(
            c,
            users,
            users.c.role == "Owner",
            users.c.active,
            users.c.email == input("Owner email: ").strip(),
        )
        check(owner, "No matching active owner", 404)
        log(c, None, "password.local-owner", owner["id"])
        print("Private owner reset code (15 minutes):", issue_code(c, owner["id"]))
