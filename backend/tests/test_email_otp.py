"""Comprehensive tests for Drivora email OTP verification, Brevo delivery, and 3-stage password reset.

Runs strictly against an isolated in-memory SQLite database and mocked Brevo HTTP transport.
Never connects to TiDB Cloud `divora`.
"""

import concurrent.futures
import re
from datetime import timedelta
from types import SimpleNamespace

import httpx
import pytest
import sqlalchemy as sa
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool

import auth
import db
import otp
import recovery

PERSON = dict(
    email=" Learner@Example.test ",
    name="Test Learner",
    phone="9988776655",
    dob="2000-01-22",
    address="Baner, Pune",
    emergency="9887766554",
    emergencyName="Test Family",
    vehicleType="Car",
    licence="None",
    timing="Morning",
    password="samplePassword1",
)
EMAIL = "learner@example.test"
NEW_PASSWORD = "somethingDifferent!9"
RESET = {"email": EMAIL, "password": NEW_PASSWORD}


@pytest.fixture
def api(monkeypatch):
    engine = sa.create_engine(
        "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
    )
    db.meta.create_all(engine)
    with engine.begin() as c:
        db.add(c, db.settings, id=1, data={})
    for module in (auth, otp, recovery):
        monkeypatch.setattr(module, "engine", engine)
    monkeypatch.setenv("BREVO_API_KEY", "test-only")
    monkeypatch.setenv("BREVO_SENDER_EMAIL", "sender@example.test")
    monkeypatch.setenv("BREVO_SENDER_NAME", "Drivora")
    monkeypatch.setenv("OTP_LENGTH", "6")
    monkeypatch.setenv("OTP_EXPIRY_MINUTES", "5")
    monkeypatch.setenv("OTP_RESEND_COOLDOWN_SECONDS", "60")
    monkeypatch.setenv("OTP_MAX_ATTEMPTS", "5")
    monkeypatch.setattr(recovery, "demo", False)
    auth.hits.clear()
    app = FastAPI()
    app.include_router(auth.router)
    app.include_router(auth.auth_router)
    app.include_router(recovery.router)
    app.include_router(recovery.auth_router)
    sent = []

    def capture(url, *, headers, json, **kwargs):
        assert url == "https://api.brevo.com/v3/smtp/email"
        assert headers["api-key"] == "test-only"
        assert json["sender"] == {"email": "sender@example.test", "name": "Drivora"}
        assert len(json["to"]) == 1
        assert "htmlContent" in json and len(json["htmlContent"]) > 100
        m = re.search(r"\b[0-9]{6}\b", json["textContent"])
        code = m[0] if m else None
        if code:
            assert "5 minutes" in json["textContent"]
            assert code not in json["subject"]
        sent.append((json["to"][0]["email"], code, json["subject"], json["textContent"]))
        return SimpleNamespace(status_code=201)

    monkeypatch.setattr(otp.httpx, "post", capture)
    with TestClient(app) as client:
        yield client, sent, engine
    auth.hits.clear()
    engine.dispose()


def signup(api, use_auth_prefix=False):
    client, sent, _ = api
    reg_url = "/api/auth/register" if use_auth_prefix else "/api/register"
    ver_url = "/api/auth/verify-email" if use_auth_prefix else "/api/register/verify"
    assert client.post(reg_url, json=PERSON).status_code == 202
    response = client.post(ver_url, json=PERSON | {"code": sent[-1][1]})
    assert response.status_code == 200
    return response.json()


def test_registration_requires_code_before_account_or_session(api, monkeypatch):
    client, sent, engine = api
    monkeypatch.setattr(otp.secrets, "randbelow", lambda n: 42)
    response = client.post("/api/auth/register", json=PERSON)
    assert response.status_code == 202 and not client.cookies
    assert response.json()["masked_email"].endswith("@example.test")
    assert sent[0][0] == EMAIL and sent[0][1] == "000042"
    assert sent[0][2] == "Drivora – Verify Your Email Address"
    assert "000042" not in response.text
    with engine.connect() as c:
        assert db.one(c, db.users) is None and db.one(c, db.sessions) is None
        saved = db.one(c, db.email_otps)
        assert len(saved["token"]) == 64 and PERSON["password"] not in str(saved)
    assert client.post("/api/auth/login", json=PERSON).status_code == 401
    # Resend within cooldown is blocked
    assert client.post("/api/auth/resend-otp", json=PERSON).status_code == 429
    assert len(sent) == 1
    verify = PERSON | {"code": "000042"}
    assert client.post("/api/auth/verify-email", json=verify | {"name": "Someone"}).status_code == 400
    assert (
        client.post(
            "/api/auth/verify-email", json=verify | {"email": "other@example.test"}
        ).status_code
        == 400
    )
    assert client.post("/api/auth/reset-password", json=verify).status_code == 400
    # Attempt to escalate role is ignored
    result = client.post("/api/auth/verify-email", json=verify | {"role": "Owner"})
    assert result.status_code == 200
    # /api/auth/verify-email sets autoLogin=False so user proceeds to login page
    assert result.json()["verified"] is True
    assert result.json()["email"] == EMAIL and result.json()["role"] == "Student"
    assert result.json()["is_email_verified"] is True
    assert result.json()["email_verified_at"] is not None
    assert not {"code", "password"}.intersection(result.json()["profile"])
    assert not client.cookies.get("access")
    # Duplicate verification/registration rejected
    assert client.post("/api/auth/verify-email", json=verify).status_code == 409
    assert client.post("/api/auth/register", json=PERSON).status_code == 409
    with engine.connect() as c:
        assert not db.one(c, db.email_otps)
    # Now login succeeds
    assert client.post("/api/auth/login", json=PERSON).status_code == 200


def test_legacy_and_explicitly_unverified_users_login_rules(api):
    client, _, engine = api
    with engine.begin() as c:
        # Legacy account with is_email_verified=None remains able to log in
        legacy_id = auth.account(
            c, "legacy@example.test", "legacyPassword1!", "Legacy User", role="Owner",
            is_email_verified=None,
        )
        # Explicitly unverified account with is_email_verified=False is blocked
        auth.account(
            c, "unverified@example.test", "unverifiedPass1!", "Unverified User",
            role="Student", is_email_verified=False,
        )
    assert legacy_id is not None
    assert client.post(
        "/api/auth/login", json={"email": "legacy@example.test", "password": "legacyPassword1!"}
    ).status_code == 200
    blocked = client.post(
        "/api/auth/login", json={"email": "unverified@example.test", "password": "unverifiedPass1!"}
    )
    assert blocked.status_code == 403


def test_unknown_and_disabled_accounts_never_receive_mail(api):
    client, sent, engine = api
    user = signup(api)
    sent.clear()
    missing = client.post("/api/auth/forgot-password", json={"email": "missing@example.test"})
    assert missing.is_success and not sent
    assert (
        missing.json()["message"]
        == "If an account exists with this email address, a verification code has been sent."
    )
    with engine.begin() as c:
        db.change(c, db.users, user["id"], active=False)
    disabled = client.post("/api/auth/forgot-password", json={"email": EMAIL})
    assert disabled.json()["message"] == missing.json()["message"] and not sent
    with engine.begin() as c:
        db.change(c, db.users, user["id"], active=True)
    active = client.post("/api/auth/forgot-password", json={"email": PERSON["email"]})
    assert active.json()["message"] == missing.json()["message"]
    assert len(sent) == 1 and sent[0][0] == EMAIL
    assert sent[0][2] == "Drivora – Password Reset Verification Code"
    assert sent[0][1] not in active.text
    # Cooldown prevents second email
    assert client.post("/api/auth/resend-reset-otp", json={"email": EMAIL}).is_success
    assert len(sent) == 1


def test_three_stage_password_reset_token_flow_and_confirmation_email(api, monkeypatch):
    client, sent, engine = api
    signup(api)
    assert client.post("/api/auth/login", json=PERSON).is_success
    sent.clear()

    # Stage 1: Request OTP
    assert client.post("/api/auth/forgot-password", json={"email": EMAIL}).is_success
    code = sent[-1][1]

    # Attempting to reset with bad token fails
    assert (
        client.post(
            "/api/auth/reset-password",
            json={
                "email": EMAIL,
                "reset_token": "not-a-valid-token",
                "password": NEW_PASSWORD,
                "confirm_password": NEW_PASSWORD,
            },
        ).status_code
        == 400
    )

    # Wrong OTP fails
    wrong = f"{(int(code) + 1) % 1000000:06d}"
    assert (
        client.post("/api/auth/verify-reset-otp", json={"email": EMAIL, "code": wrong}).status_code
        == 400
    )

    # Stage 2: Verify OTP -> returns single-use reset token
    verified = client.post("/api/auth/verify-reset-otp", json={"email": EMAIL, "code": code})
    assert verified.status_code == 200
    token = verified.json()["reset_token"]
    assert len(token) >= 32
    # OTP is consumed and cannot be verified again
    assert (
        client.post("/api/auth/verify-reset-otp", json={"email": EMAIL, "code": code}).status_code
        == 400
    )
    with engine.connect() as c:
        stored_token = db.one(c, db.password_reset_tokens)
        assert stored_token is not None
        assert stored_token["token_hash"] != token
        assert len(stored_token["token_hash"]) == 64

    # Stage 3: Password mismatch rejected without consuming token
    assert (
        client.post(
            "/api/auth/reset-password",
            json={
                "email": EMAIL,
                "reset_token": token,
                "password": NEW_PASSWORD,
                "confirm_password": "differentPassword1!",
            },
        ).status_code
        == 422
    )

    # Short password rejected
    assert (
        client.post(
            "/api/auth/reset-password",
            json={
                "email": EMAIL,
                "reset_token": token,
                "password": "short",
                "confirm_password": "short",
            },
        ).status_code
        == 422
    )

    # Wrong email association rejected
    assert (
        client.post(
            "/api/auth/reset-password",
            json={
                "email": "other@example.test",
                "reset_token": token,
                "password": NEW_PASSWORD,
                "confirm_password": NEW_PASSWORD,
            },
        ).status_code
        == 400
    )

    # Valid reset succeeds, revokes sessions, sends confirmation email
    ok = client.post(
        "/api/auth/reset-password",
        json={
            "email": EMAIL,
            "reset_token": token,
            "password": NEW_PASSWORD,
            "confirm_password": NEW_PASSWORD,
        },
    )
    assert ok.status_code == 200
    # Token cannot be reused
    assert (
        client.post(
            "/api/auth/reset-password",
            json={
                "email": EMAIL,
                "reset_token": token,
                "password": "anotherPassword!12",
                "confirm_password": "anotherPassword!12",
            },
        ).status_code
        == 400
    )
    with engine.connect() as c:
        assert not db.one(c, db.sessions)
        assert not db.one(c, db.email_otps)
        user_row = db.one(c, db.users)
        assert user_row["password_changed_at"] is not None
    # Confirmation email sent without password
    assert sent[-1][2] == "Drivora – Your Password Has Been Changed"
    assert NEW_PASSWORD not in sent[-1][3]
    # Old session/refresh revoked, old password fails, new password works
    assert client.post("/api/refresh").status_code == 401
    assert client.post("/api/auth/login", json=PERSON).status_code == 401
    assert client.post("/api/auth/login", json=RESET).status_code == 200


def test_expired_reset_token_rejected(api):
    client, sent, engine = api
    signup(api)
    assert client.post("/api/auth/forgot-password", json={"email": EMAIL}).is_success
    code = sent[-1][1]
    token = client.post(
        "/api/auth/verify-reset-otp", json={"email": EMAIL, "code": code}
    ).json()["reset_token"]
    with engine.begin() as c:
        c.execute(
            db.password_reset_tokens.update().values(
                expires_at=db.utc_now() - timedelta(seconds=1)
            )
        )
    assert (
        client.post(
            "/api/auth/reset-password",
            json={
                "email": EMAIL,
                "reset_token": token,
                "password": NEW_PASSWORD,
                "confirm_password": NEW_PASSWORD,
            },
        ).status_code
        == 400
    )


def test_password_change_is_single_use_and_revokes_sessions(api):
    client, sent, engine = api
    signup(api)
    assert client.post("/api/login", json=PERSON).is_success
    assert client.post("/api/forgot-password", json={"email": EMAIL}).is_success
    code = sent[-1][1]
    valid = RESET | {"code": code}
    assert (
        client.post("/api/reset-password", json=valid | {"email": "x@example.test"}).status_code
        == 400
    )
    assert client.post("/api/reset-password", json=valid | {"password": "short"}).status_code == 422
    wrong = f"{(int(code) + 1) % 1000000:06d}"
    assert client.post("/api/reset-password", json=valid | {"code": wrong}).status_code == 400
    assert client.post("/api/login", json=PERSON).is_success
    assert client.post("/api/reset-password", json=valid).is_success
    assert client.post("/api/reset-password", json=valid).status_code == 400
    with engine.connect() as c:
        assert not db.one(c, db.sessions) and not db.one(c, db.email_otps)
    assert client.post("/api/refresh").status_code == 401
    assert client.post("/api/login", json=PERSON).status_code == 401
    assert client.post("/api/login", json=RESET).is_success


@pytest.mark.parametrize("purpose", ["register", "reset"])
def test_attempt_limit_resend_and_expiration(api, monkeypatch, purpose):
    client, sent, engine = api
    if purpose == "reset":
        signup(api)
    times = [otp.now()]
    monkeypatch.setattr(otp, "now", lambda: times[0])
    codes = iter((101, 102, 103))
    monkeypatch.setattr(otp.secrets, "randbelow", lambda n: next(codes))
    start = "/api/register" if purpose == "register" else "/api/forgot-password"
    end = "/api/register/verify" if purpose == "register" else "/api/reset-password"

    def submit(code):
        return client.post(end, json=PERSON | {"code": code})

    assert client.post(start, json=PERSON).is_success
    for _ in range(otp.ATTEMPTS):
        assert submit("900000").status_code == 400
    assert submit("000101").status_code == 400
    with engine.connect() as c:
        assert db.one(c, db.email_otps)["attempts"] == 0
    times[0] += timedelta(seconds=otp.COOLDOWN)
    assert client.post(start, json=PERSON).is_success
    assert sent[-1][1] == "000102"
    times[0] += timedelta(seconds=otp.COOLDOWN)
    assert client.post(start, json=PERSON).is_success
    assert submit("000102").status_code == 400
    times[0] += timedelta(seconds=otp.TTL)
    assert submit("000103").status_code == 400


def test_delivery_failure_and_transient_retry(api, monkeypatch):
    client, _, engine = api
    monkeypatch.setattr(otp.time, "sleep", lambda _s: None)

    def timeout(*args, **kwargs):
        raise httpx.TimeoutException("simulated timeout")

    monkeypatch.setattr(otp.httpx, "post", timeout)
    assert client.post("/api/register", json=PERSON).status_code == 503
    monkeypatch.setattr(otp.httpx, "post", lambda *a, **kw: SimpleNamespace(status_code=401))
    assert client.post("/api/register", json=PERSON).status_code == 503
    with engine.connect() as c:
        assert not db.one(c, db.users) and not db.one(c, db.email_otps)

    # Transient 503 followed by 201 succeeds on retry
    calls = {"count": 0}

    def flaky(*args, **kwargs):
        calls["count"] += 1
        return SimpleNamespace(status_code=503 if calls["count"] == 1 else 201)

    monkeypatch.setattr(otp.httpx, "post", flaky)
    assert client.post("/api/register", json=PERSON).status_code == 202
    assert calls["count"] == 2

    monkeypatch.setenv("BREVO_API_KEY", "")
    assert client.post("/api/register", json=PERSON).status_code == 503
    assert client.post("/api/forgot-password", json=RESET).status_code == 503


def test_concurrent_verify_and_reset_allow_only_single_use(api):
    client, sent, engine = api
    signup(api)
    assert client.post("/api/auth/forgot-password", json={"email": EMAIL}).is_success
    code = sent[-1][1]
    token = client.post(
        "/api/auth/verify-reset-otp", json={"email": EMAIL, "code": code}
    ).json()["reset_token"]

    # Ensure atomic conditional UPDATE blocks reuse when simulating concurrent race
    with engine.begin() as c:
        c.execute(db.password_reset_tokens.update().values(used_at=db.utc_now()))
    assert (
        client.post(
            "/api/auth/reset-password",
            json={
                "email": EMAIL,
                "reset_token": token,
                "password": NEW_PASSWORD,
                "confirm_password": NEW_PASSWORD,
            },
        ).status_code
        == 400
    )

    # Reset used_at to None and test with two separate TestClient calls against real file SQLite
    import tempfile
    from pathlib import Path

    with tempfile.TemporaryDirectory() as td:
        f_engine = sa.create_engine(
            f"sqlite:///{Path(td) / 'race.db'}",
            connect_args={"check_same_thread": False, "timeout": 15},
        )
        db.meta.create_all(f_engine)
        with f_engine.begin() as c:
            db.add(c, db.settings, id=1, data={})
            uid = auth.account(c, EMAIL, PERSON["password"], "Test Learner", role="Student", is_email_verified=True)
            stamp = db.utc_now()
            db.add(
                c,
                db.password_reset_tokens,
                user_id=uid,
                email=EMAIL,
                token_hash=recovery._hash_reset_token("race-token-12345"),
                created_at=stamp,
                expires_at=stamp + timedelta(minutes=10),
                used_at=None,
            )
        old_auth_eng, old_otp_eng, old_rec_eng = auth.engine, otp.engine, recovery.engine
        auth.engine = otp.engine = recovery.engine = f_engine
        try:
            app = FastAPI()
            app.include_router(recovery.auth_router)

            def attempt_reset(_):
                with TestClient(app) as tc:
                    return tc.post(
                        "/api/auth/reset-password",
                        json={
                            "email": EMAIL,
                            "reset_token": "race-token-12345",
                            "password": NEW_PASSWORD,
                            "confirm_password": NEW_PASSWORD,
                        },
                    ).status_code

            with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
                results = list(pool.map(attempt_reset, range(2)))
        finally:
            auth.engine, otp.engine, recovery.engine = old_auth_eng, old_otp_eng, old_rec_eng
            f_engine.dispose()
    assert sorted(results) == [200, 400]
