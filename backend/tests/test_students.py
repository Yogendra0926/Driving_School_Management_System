import uuid
from datetime import timedelta
from unittest.mock import patch

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from db import engine, env, now, resets
from main import app
from seed import seed


@pytest.fixture(scope="module")
def clients():
    command.upgrade(Config("alembic.ini"), "head")
    with engine.begin() as c:
        seed(c)
    owner = TestClient(app)
    assert owner.post(
        "/api/login", json={"email": "owner@drivora.test", "password": env("DEMO_PASSWORD")}
    ).is_success
    return owner


def payload():
    return dict(
        email=uuid.uuid4().hex + "@example.test",
        role="Owner",
        name="Test Learner",
        phone="9988776655",
        dob="2000-01-22",
        address="Baner, Pune",
        emergency="9887766554",
        emergencyName="Test Family",
        vehicleType="Car",
        licence="None",
        timing="Morning",
        female=True,
        pickup="Gate 1",
        password="samplePassword1",
    )


def action(client, op, **data):
    return client.post(
        "/api/action/" + op, json=data, headers={"Idempotency-Key": uuid.uuid4().hex}
    )


def register():
    student = TestClient(app)
    person = payload()
    with patch("otp.configured", return_value=True), patch("otp.send", return_value=True) as mail:
        assert student.post("/api/register", json=person).status_code == 202
        code = mail.call_args.args[2]
    result = student.post("/api/register/verify", json=person | {"code": code})
    assert result.status_code == 200, result.text
    user = result.json()
    assert (
        user["role"] == "Student"
        and user["profile"]["timing"] == "Morning"
        and "password" not in user["profile"]
    )
    return student, user


def test_recovery(clients):
    s, u = register()
    assert s.post("/api/register", json=payload() | {"phone": "123"}).status_code == 422
    guest = TestClient(app)
    link = "/api/recovery-code/" + str(u["id"])
    assert s.post(link).status_code == 403
    msg = guest.post("/api/forgot-password", json={"email": u["email"]}).json()
    assert (
        msg
        == guest.post("/api/forgot-password", json={"email": "missing@example.test"}).json()
        == {"delivery": "office"}
    )
    body = dict(
        email=u["email"], password="changedExample2", code=clients.post(link).json()["code"]
    )
    with engine.begin() as c:
        c.execute(
            resets.update()
            .where(resets.c.user == u["id"])
            .values(expires=now() - timedelta(minutes=1))
        )
    assert guest.post("/api/reset-password", json=body).status_code == 400
    body["code"] = clients.post(link).json()["code"]
    assert guest.post("/api/reset-password", json=body).is_success
    assert guest.post("/api/reset-password", json=body).status_code == 400
    assert s.get("/api/state").status_code == 401 and s.post("/api/refresh").status_code == 401
    assert guest.post("/api/login", json=body).is_success


def test_offline_purchase(clients):
    s, u = register()
    course = s.get("/api/school").json()["courses"][2]
    data = dict(course=course["id"], method="UPI", total=course["price"], half=True)
    assert action(s, "buy", **(data | {"total": 1})).status_code == 409
    result = action(s, "buy", **data)
    assert result.is_success, result.text
    payment = dict(id=result.json()["order"], reference=uuid.uuid4().hex)
    assert not s.get("/api/state").json()["enrollments"]
    assert action(s, "confirmPurchase", **payment).status_code == 403
    assert action(clients, "confirmPurchase", **payment).is_success
    assert action(clients, "confirmPurchase", **payment).status_code == 409
    assert action(s, "buy", **data).status_code == 409
    state = s.get("/api/state").json()
    assert state["balances"][str(u["id"])] == "5250.00"
    assert sum(x["available"] for x in state["ledger"] if x["kind"] == "Practical") == 20
    assert s.get("/api/availability", params={"day": str(now().date() + timedelta(days=3))}).json()[
        "times"
    ]
    assert s.get("/api/report/" + str(u["id"])).content.startswith(b"%PDF")


def test_refresher_demo(clients):
    s, u = register()
    course = s.get("/api/school").json()["courses"][3]
    data = dict(course=course["id"], method="Local demo", total=2100, units=3)
    assert action(s, "buy", **data).status_code == 422
    result = action(s, "buy", **data, licensed=True)
    assert result.is_success, result.text
    state = s.get("/api/state").json()
    assert state["balances"][str(u["id"])] == "0.00"
    assert sum(x["available"] for x in state["ledger"]) == 3


def test_gateway_waits_for_verified_capture(clients, monkeypatch):
    import hmac

    import payments

    monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_test_local")
    monkeypatch.setenv("RAZORPAY_KEY_SECRET", "test-only")
    s, u = register()
    course = s.get("/api/school").json()["courses"][0]
    key = uuid.uuid4().hex
    pid = "pay_" + key

    def gateway(method, path, **kwargs):
        if method == "POST":
            return {"id": key, "amount": 350000}
        return dict(id=pid, order_id=key, currency="INR", amount=350000, status="captured")

    monkeypatch.setattr(payments, "gateway", gateway)
    assert action(s, "buy", course=course["id"], method="Razorpay test", total=3500).is_success
    assert s.post("/api/order").json()["order_id"] == key
    body = dict(razorpay_order_id=key, razorpay_payment_id=pid, razorpay_signature="bad")
    assert s.post("/api/verify", json=body).status_code == 403
    assert not s.get("/api/state").json()["enrollments"]
    body["razorpay_signature"] = hmac.digest(
        b"test-only", (key + "|" + pid).encode(), "sha256"
    ).hex()
    for _ in range(2):
        assert s.post("/api/verify", json=body).is_success
    assert len(s.get("/api/state").json()["enrollments"]) == 1
