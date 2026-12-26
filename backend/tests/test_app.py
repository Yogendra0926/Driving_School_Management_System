import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal

import pytest
from alembic import command as alembic
from alembic.config import Config
from fastapi import HTTPException, WebSocketDisconnect
from fastapi.testclient import TestClient

from db import (
    add,
    balance,
    change,
    engine,
    env,
    get,
    lock,
    money,
    notices,
    now,
    orders,
    rows,
    slots,
)
from finance import due, metrics, payroll
from main import app, reminders
from schedule import Planner, late, transition
from seed import seed


@pytest.fixture(scope="module", autouse=True)
def setup():
    alembic.upgrade(Config("alembic.ini"), "head")
    with engine.begin() as c:
        seed(c, True)
    global owner, office, student, parent, teacher, state, s, t, v
    owner, office, student, parent, teacher = [
        login(x) for x in ["owner", "office1", "student1", "parent1", "coach1"]
    ]
    state = owner.get("/api/state").json()
    s = [x["id"] for x in state["people"] if x["role"] == "Student"]
    t = [x["id"] for x in state["people"] if x["role"] == "Instructor"]
    v = [x["id"] for x in state["vehicles"]]


def login(name):
    client = TestClient(app)
    r = client.post(
        "/api/login", json=dict(email=name + "@drivora.test", password=env("DEMO_PASSWORD"))
    )
    assert r.status_code == 200
    return client


def act(a, user=None, expected=200, key=None, **p):
    r = (user or owner).post(
        "/api/action/" + a, json=p, headers={"Idempotency-Key": key or uuid.uuid4().hex}
    )
    assert r.status_code == expected, (a, r.text[:250])
    return r.json()


def day(n, h=8, m=0):
    return (now().replace(hour=h, minute=m, second=0) + timedelta(days=n)).isoformat()


def q(n=0, j=0, k=0, start=None):
    return dict(student=s[n], teacher=t[j], vehicle=v[k], strict=True, start=start or day(4))


def test_auth():
    assert (
        TestClient(app)
        .post("/api/login", json=dict(email="owner@drivora.test", password="bad"))
        .status_code
        == 401
    )
    act("activate", office, 403, id=s[1])
    assert student.get(f"/api/report/{s[1]}").status_code == 403
    assert parent.get(f"/api/coach/{s[1]}").status_code == 403
    assert parent.get(f"/api/coach/{s[0]}").json()["source"].startswith("Rule")
    assert all(x["student"] == s[0] for x in parent.get("/api/state").json()["ledger"])
    assert "password" not in state["me"]


def test_websocket():
    with pytest.raises(WebSocketDisconnect):
        with TestClient(app).websocket_connect("/api/ws"):
            pass
    with parent.websocket_connect("/api/ws") as socket:
        a = socket.receive_json()
        act("read", parent)
        b = socket.receive_json()
        assert b["id"] != a["id"] and b["event"] == "dashboard.refresh"


def test_conversion():
    e = next(e for e in state["leads"] if e["name"] == "Rahul Sharma")
    a = act("convert", id=e["id"], password="temporary123")
    assert a == act("convert", id=e["id"])
    with engine.connect() as c:
        assert balance(c, a["student"]) == 20


def test_booking():
    data = q()
    r = act("book", student, key="same-request", **data)
    assert act("book", student, key="same-request", **data) == r
    for args in [q(1, 0, 1), q(1, 1, 0), q(0, 1, 1)]:
        assert act("book", expected=409, **args)["detail"]["alternatives"]
    act("book", **q(1, start=day(4, 8, 45)))
    act("reschedule", student, id=r["bookings"][0], **q(start=day(5)))
    act("lesson", student, id=r["bookings"][0], **{"status": "Cancelled"})


def test_race():
    def race(n):
        return (
            [office, owner][n]
            .post(
                "/api/action/book",
                json=q(n + 2, start=day(6)),
                headers={"Idempotency-Key": uuid.uuid4().hex},
            )
            .status_code
        )

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(race, [0, 1])) == [200, 409]


def test_outages():
    act("book", expected=409, **q(0, 4, 0, day(1)))
    act("book", expected=409, **q(0, 0, 1, day(1)))
    assert act("breakdown", id=v[6], start=day(1, 0), end=day(2, 0))["recovered"] == 8
    assert act("absence", id=t[0], start=day(1, 0), end=day(2, 0))["recovered"] >= 1
    assert len(act("batch")["bookings"]) > 0


@pytest.mark.parametrize("minutes,expected", [(120, True), (180, False), (181, False)])
def test_late(minutes, expected):
    clock = now()
    assert late(clock + timedelta(minutes=minutes), clock, 180) == expected


def test_completion():
    with engine.begin() as c:
        cfg = lock(c)
        i = Planner(c).book(q(9, start=day(9)) | {"kind": "Practical"})
        change(c, slots, i, status="In Progress", details={"started": day(-1)})
        b = get(c, slots, i)
        n = balance(c, s[9])
        transition(c, b, "Completed", {}, cfg)
        with pytest.raises(HTTPException):
            transition(c, get(c, slots, i), "Completed", {}, cfg)
        assert balance(c, s[9]) == n
    assert payroll([{"status": "Completed", "details": {"minutes": 45}}], 300) == (
        45,
        Decimal("225"),
    )


def test_money():
    with engine.connect() as c:
        n = balance(c, s[0])
        assert due(rows(c, money, money.c.student == s[0])) == 5250
    for k in ["Payment", "Refund", "Government", "Extra"]:
        act("transaction", kind=k, amount="100", count=1, reference=k + "-test", student=s[0])
    with engine.connect() as c:
        assert balance(c, s[0]) == n + 1
        assert due(rows(c, money, money.c.student == s[0])) == 5800
        m = metrics(c, day(-50)[:10], day(0)[:10])
        assert m["kpi"]["Active learners"] == 121
        assert (
            m["kpi"]["Revenue INR"]
            == sum(x["amount"] for x in rows(c, money, money.c.kind == "Course")) + 350
        )
    assert student.get(f"/api/report/{s[0]}").content.startswith(b"%PDF")


def test_licence_and_alerts():
    act("licence", student=s[5], issued=day(0)[:10], expiry=day(120)[:10], status="Waiting Period")
    act("book", expected=409, kind="RTO", **q(5, start=day(29)))
    act("book", kind="RTO", **q(5, start=day(30)))
    reminders()
    reminders()
    with engine.connect() as c:
        assert (
            len(rows(c, notices, notices.c.user == s[0], notices.c.message.like("%LL expires%")))
            == 1
        )


def test_webhook(monkeypatch):
    import hmac
    import json

    monkeypatch.setenv("RAZORPAY_WEBHOOK_SECRET", "test-only")
    with engine.begin() as c:
        add(c, orders, ref="order_local", student=s[1], amount=100, status="Created")
    body = json.dumps(
        {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": dict(
                        order_id="order_local",
                        id="pay_local",
                        currency="INR",
                        status="captured",
                        amount=10000,
                    )
                }
            },
        }
    ).encode()
    assert owner.post("/api/webhook", content=body).status_code == 403
    for _ in range(2):
        assert (
            owner.post(
                "/api/webhook",
                content=body,
                headers={"x-razorpay-signature": hmac.digest(b"test-only", body, "sha256").hex()},
            ).status_code
            == 200
        )
    with engine.connect() as c:
        assert len(rows(c, money, money.c.reference == "pay_local")) == 1


def test_quiz():
    a = act("quiz", student, mode="Exam")
    assert len(a["items"]) == 10 and "answer" not in a["items"][0]
    assert "score" in act("submit", student, id=a["id"], answers=[1] * 10)


@pytest.mark.parametrize(
    "minutes,reason,loss",
    [
        (120, "Cancelled", 1),
        (180, "Cancelled", 0),
        (181, "Cancelled", 0),
        (15, "School Cancelled", 0),
    ],
)
def test_cancellation_ledger(monkeypatch, minutes, reason, loss):
    from datetime import datetime

    import schedule

    data = q(8, start=day(17, 9))
    with engine.connect() as c:
        before = balance(c, s[8])
    booking = act("book", **data)["bookings"][0]
    fixed = datetime.fromisoformat(data["start"]) - timedelta(minutes=minutes)
    monkeypatch.setattr(schedule, "now", lambda: fixed)
    closed = act("lesson", status=reason, id=booking)
    assert closed["status"] == ("Late Cancelled" if loss else reason)
    act("lesson", status=reason, id=booking, expected=409)
    with engine.connect() as c:
        assert balance(c, s[8]) == before - loss


def test_simulator_and_strict_preference():
    act("book", expected=409, kind="Simulator", **q(2, start=day(11)))
    act("book", expected=409, female=True, **q(2, 1, 0, day(11)))
    act("book", kind="Simulator", **q(2, 0, 18, day(11)))
    act("book", expected=409, kind="Simulator", **q(3, 1, 18, day(11)))
