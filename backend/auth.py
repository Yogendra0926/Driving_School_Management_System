import hashlib
import re
import secrets
import time
from collections import defaultdict
from datetime import date, timedelta
from typing import Literal

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

import otp
from db import (
    add,
    check,
    engine,
    env,
    get,
    lock,
    log,
    now,
    one,
    prod,
    secret,
    sessions,
    users,
    utc_now,
)

router = APIRouter(prefix="/api", tags=["Auth"])
auth_router = APIRouter(prefix="/api/auth", tags=["Auth"])
hasher = PasswordHasher()
dummy = hasher.hash(secrets.token_urlsafe())
hits = defaultdict(list)


def limit(k, n=12):
    clock = time.monotonic()
    hits[k] = [x for x in hits[k] if clock - x < 60]
    check(len(hits[k]) < n, "Try again in a minute", 429)
    hits[k].append(clock)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def public(u):
    return {k: v for k, v in u.items() if k != "password"}


def identity(c, token):
    try:
        payload = jwt.decode(token, secret, algorithms=["HS256"])
        session = get(c, sessions, payload["sid"])
        check(session["expires"] > now() and session["user"] == int(payload["sub"]))
        u = get(c, users, session["user"])
        check(u["active"])
        return u
    except (jwt.InvalidTokenError, HTTPException, KeyError):
        raise HTTPException(401, "Sign in again")


def current(c, r):
    return identity(c, r.cookies.get("access", ""))


def issue(c, u, response):
    token = secrets.token_urlsafe(36)
    i = add(c, sessions, user=u["id"], token=digest(token), expires=now() + timedelta(days=7))
    ttl = int(env("ACCESS_TOKEN_EXPIRE_MINUTES", "30")) * 60
    access = jwt.encode(
        dict(sub=str(u["id"]), sid=i, exp=int(time.time()) + ttl), secret, algorithm="HS256"
    )
    for k, value, age in [("access", access, ttl), ("refresh", token, 604800)]:
        response.set_cookie(
            k, value, max_age=age, httponly=True, samesite="strict", secure=prod, path="/api"
        )
    return public(u)


def account(
    c,
    email,
    password,
    name,
    role="Student",
    phone="",
    profile=None,
    is_email_verified=None,
    email_verified_at=None,
):
    check(
        re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email)
        and name.strip()
        and 10 <= len(password) <= 128,
        "Provide a name, valid email and password of 10–128 characters",
        422,
    )
    return add(
        c,
        users,
        email=email.lower().strip(),
        name=name,
        role=role,
        phone=phone,
        profile=profile or {},
        password=hasher.hash(password),
        active=True,
        created=now(),
        is_email_verified=is_email_verified,
        email_verified_at=email_verified_at,
    )


class Auth(BaseModel):
    email: str = Field(max_length=160)
    password: str = Field(max_length=128)
    name: str = Field(default="", max_length=150)
    phone: str = Field(default="", max_length=20)


class Registration(Auth):
    phone: str = Field(pattern=r"^[6-9][0-9]{9}$")
    dob: date
    address: str = Field(min_length=5, max_length=250)
    emergency: str = Field(pattern=r"^[6-9][0-9]{9}$")
    emergencyName: str = Field(min_length=2, max_length=100)
    vehicleType: Literal["Car", "Scooter", "Undecided"]
    licence: Literal["None", "Learner", "Full"]
    timing: Literal["Morning", "Evening", "Flexible"]
    pickup: str = Field(default="", max_length=250)
    female: bool = False


class VerifiedRegistration(Registration):
    code: str = Field(pattern=r"^[0-9]{4,10}$")
    autoLogin: bool = True


def validate_registration(p):
    p.email = otp.normalize(p.email)
    check(
        p.name.strip() and len(p.password) >= 10,
        "Enter a name and a password of 10-128 characters.",
        422,
    )
    check(date(1900, 1, 1) <= p.dob < now().date(), "Enter a valid date of birth", 422)
    check(
        len(p.address.strip()) >= 5 and len(p.emergencyName.strip()) >= 2,
        "Complete address and emergency contact",
        422,
    )
    check(p.emergency != p.phone, "Provide a different emergency contact number", 422)
    return p.model_dump(mode="json", exclude={"code", "autoLogin"})


def require_new_email(c, email):
    check(
        not one(c, users, users.c.email == email),
        "Email already registered. Sign in or reset your password.",
        409,
    )


def _send_registration_otp(r: Request, p: Registration):
    client_host = r.client.host if r.client else "unknown"
    limit(client_host + ":register", 12)
    binding = validate_registration(p)
    limit("signup:" + digest(p.email), 5)
    check(otp.configured(), otp.UNAVAILABLE, 503)
    with engine.begin() as c:
        lock(c)
        require_new_email(c, p.email)
        challenge = otp.create(c, p.email, "register", binding)
    check(challenge, "Wait one minute before requesting another code.", 429)
    check(otp.deliver(p.email, "register", challenge), otp.UNAVAILABLE, 503)
    return {
        "delivery": "email",
        "expires_in": otp.otp_ttl(),
        "resend_after": otp.otp_cooldown(),
        "masked_email": otp.mask_email(p.email),
        "message": "A verification code has been sent to your email address.",
    }


@router.post("/register", status_code=202)
def register(r: Request, p: Registration):
    return _send_registration_otp(r, p)


@auth_router.post("/register", status_code=202)
def auth_register(r: Request, p: Registration):
    return _send_registration_otp(r, p)


@router.post("/register/resend-otp", status_code=202)
def resend_register_otp(r: Request, p: Registration):
    return _send_registration_otp(r, p)


@auth_router.post("/resend-otp", status_code=202)
def auth_resend_otp(r: Request, p: Registration):
    return _send_registration_otp(r, p)


def _verify_registration(r: Request, response: Response, p: VerifiedRegistration):
    client_host = r.client.host if r.client else "unknown"
    limit(client_host + ":register-verify", 20)
    binding = validate_registration(p)
    limit("signup-verify:" + digest(p.email), 15)
    with engine.begin() as c:
        lock(c)
        require_new_email(c, p.email)
        if otp.consume(c, p.email, "register", p.code, binding):
            profile = p.model_dump(
                mode="json",
                exclude={"name", "email", "phone", "password", "code", "autoLogin"},
            )
            verified_at = utc_now()
            uid = account(
                c,
                p.email,
                p.password,
                p.name.strip(),
                role="Student",
                phone=p.phone,
                profile=profile,
                is_email_verified=True,
                email_verified_at=verified_at,
            )
            log(c, uid, "register")
            log(c, uid, "email.verified")
            user = get(c, users, uid)
            if p.autoLogin:
                return issue(c, user, response)
            result = public(user)
            result["verified"] = True
            result["message"] = "Email verified successfully. You can now sign in."
            return result
    raise HTTPException(400, otp.INVALID)


@router.post("/register/verify")
def verify_registration(r: Request, response: Response, p: VerifiedRegistration):
    return _verify_registration(r, response, p)


@auth_router.post("/verify-email")
def auth_verify_email(r: Request, response: Response, p: VerifiedRegistration):
    p.autoLogin = False
    return _verify_registration(r, response, p)


@router.post("/login")
@auth_router.post("/login")
def login(r: Request, response: Response, p: Auth):
    client_host = r.client.host if r.client else "unknown"
    limit(client_host + ":" + r.url.path)
    with engine.begin() as c:
        u = one(c, users, users.c.email == p.email.strip().lower())
        try:
            hasher.verify(u["password"] if u else dummy, p.password)
        except VerificationError:
            raise HTTPException(401, "Invalid credentials")
        check(u and u["active"], "Account disabled")
        # Legacy accounts have is_email_verified=None and remain able to sign in.
        # Only explicitly unverified accounts (is_email_verified=False) are blocked.
        check(
            u.get("is_email_verified") is not False,
            "Please verify your email address before signing in.",
            403,
        )
        log(c, u["id"], "login")
        return issue(c, u, response)


@router.post("/refresh")
@router.post("/logout")
def refresh(r: Request, response: Response):
    with engine.begin() as c:
        lock(c)
        s = one(c, sessions, sessions.c.token == digest(r.cookies.get("refresh", "")))
        if s:
            c.execute(sessions.delete().where(sessions.c.id == s["id"]))
        if r.url.path.endswith("logout"):
            for k in ("access", "refresh"):
                response.delete_cookie(k, path="/api")
            return {}
        check(s and s["expires"] > now(), "Sign in again", 401)
        u = get(c, users, s["user"])
        check(u["active"])
        return issue(c, u, response)
