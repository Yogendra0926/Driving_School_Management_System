"""Build an insert-only TiDB load fixture. No connection to the configured app DB."""

import json
import secrets
from datetime import timedelta
from io import BytesIO
from pathlib import Path

import sqlalchemy as sa
from argon2 import PasswordHasher
from dateutil.relativedelta import relativedelta
from reportlab.pdfgen.canvas import Canvas
from sqlalchemy.dialects import mysql

import db
from bank import bank
from seed import names, skills

SCHEMA = "divora_loadtest"
OUT = Path(__file__).resolve().parents[1] / ".local"
today = db.now().replace(hour=0, minute=0, second=0, microsecond=0)


def day(n, h=9):
    return today + timedelta(days=n, hours=h)


def document(i):
    stream = BytesIO()
    p = Canvas(stream, pagesize=(360, 160), invariant=1)
    p.drawString(24, 110, "DSMS / SYNTHETIC DOCUMENT")
    p.drawString(24, 80, f"Training record {i:03} | For load testing only")
    p.drawString(24, 50, "No personal data. Not valid as identification.")
    p.save()
    return stream.getvalue()


def build(password):
    rows = {t.name: [] for t in db.meta.sorted_tables}

    def put(table, **values):
        items = rows[table.name]
        items.append(dict(id=len(items) + 1, **values))
        return len(items)

    hashed = PasswordHasher().hash(password)
    questions = list(bank())
    given = [s.split()[0] for s in names] + ["Nisha", "Pranav", "Tanvi", "Yash", "Manav", "Kavya"]
    family = "Shah Patil Mehta Joshi Kale Verma Rao Shinde Singh Jain Nair Kulkarni Khan Das Sharma Gupta".split()
    for j in range(248):
        role, tag = (
            ("Student", f"student{j + 1}")
            if j < 200
            else ("Instructor", f"coach{j - 199}")
            if j < 210
            else ("Parent", f"parent{j - 209}")
            if j < 245
            else ("Office", f"office{j - 244}")
            if j < 247
            else ("Owner", "owner")
        )
        profile = {"pickup": ["Baner", "Kothrud", "Wakad", "Aundh"][j % 4], "timing": "Flexible"}
        if role == "Instructor":
            profile = {
                "from": 6,
                "to": 20,
                "female": j % 2 == 0,
                "skills": ["Car", "Scooter"],
                "rate": 300,
            }
        put(
            db.users,
            name=given[j % 16] + " " + family[j // 16],
            email=tag + "@dsms.invalid",
            phone=f"000000{j:04}",
            password=hashed,
            profile=profile,
            active=True,
            role=role,
            created=day(-155),
            is_email_verified=True,
            email_verified_at=day(-155),
        )
    for j in range(200):
        i = j + 1
        # The application reads settings row 1 only. Remaining rows model unused configurations.
        put(
            db.settings,
            data=dict(
                open=6,
                close=20,
                buffer=0,
                late=180,
                noShow=True,
                extra=450 + j,
                tax=0,
                expiry=7,
                weights=[60, 25, 15],
                threshold=3,
            ),
        )
        label, fee, mins, credits = [
            ("Two-Wheeler", 3500, 30, 10),
            ("Car Learner", 7500, 45, 20),
            ("Car + Licence", 10500, 45, 20),
            ("Refresher", 700, 60, 1),
        ][j % 4]
        kind = "Scooter" if j % 4 == 0 else "Car"
        package = label if j < 4 else f"{label} / Test batch {j // 4 + 1:02}"
        put(
            db.courses,
            name=package,
            price=fee,
            kind=kind,
            minutes=mins,
            credits=dict(Practical=credits, Theory=0, Simulator=0, Assistance=0),
        )
        put(
            db.fleet,
            name=f"{kind} {i:03}",
            kind=kind,
            status="Available",
            registration=f"TEST-{i:04}",
            details=dict(
                model="Activa" if kind == "Scooter" else "Swift",
                km=8000 + 41 * j,
                transmission="Automatic" if kind == "Scooter" else "Manual",
                fuel="Petrol",
                insurance=str(day(2 + j).date()),
                service=str(day(3 + j % 60).date()),
            ),
        )
        put(
            db.leave,
            teacher=None,
            vehicle=i,
            start=day(30 + j % 20, 7),
            end=day(30 + j % 20, 12),
            reason="Service",
        )
        u = rows["users"][j]
        put(db.links, parent=211 + j % 35, student=i)
        put(
            db.leads,
            name=u["name"],
            email=u["email"],
            phone=u["phone"],
            course=i,
            source=["Website", "WhatsApp", "Phone", "Walk-in"][j % 4],
            status="Converted",
            details={"trial": False},
            student=i,
            created=day(-130 + j % 20),
        )
        joined = day(-100 + j % 15)
        put(db.enrol, student=i, course=i, active=True, created=joined)
        put(
            db.ledger,
            student=i,
            booking=None,
            kind="Practical",
            available=credits,
            reserved=0,
            consumed=0,
            reason="Admission",
            created=joined,
        )
        issued = day(-80 + j % 20).date()
        start = day(-22 + j // 10, 8 + j % 5)
        teacher = 201 + j % 10
        booking = put(
            db.slots,
            student=i,
            teacher=teacher,
            vehicle=i,
            start=start,
            end=start + timedelta(hours=1),
            kind="RTO",
            status="Completed",
            details={"minutes": 60},
        )
        result = "Failed" if j % 4 == 0 else "Passed"
        put(db.tests, booking=booking, result=result)
        put(
            db.lic,
            student=i,
            status="Driving Test " + result,
            issued=issued,
            expiry=issued + relativedelta(months=6),
            details=dict(holder=u["name"], number=f"TEST-LL-{i}"),
        )
        put(
            db.fine,
            vehicle=i,
            booking=booking,
            start=start + timedelta(minutes=10),
            amount=100 + 50 * (j % 9),
            location=u["profile"]["pickup"],
            details=dict(status="Investigating", paid=False),
        )
        put(
            db.queue,
            student=i,
            start=day(8 + j % 10, 8 + j % 6),
            status="Waiting",
            details={"female": False},
        )
        put(
            db.money,
            student=i,
            teacher=None,
            vehicle=None,
            kind="Course",
            amount=fee,
            reference=f"Admission-{i}",
            method="",
            note=package,
            created=joined,
            details={},
        )
        paid = j < 50
        method = ["UPI", "Cash", "Card"][j % 3]
        put(
            db.purchases,
            student=i,
            course=i,
            units=1,
            total=fee,
            amount=fee,
            method=method,
            status="Enrolled" if paid else "Cancelled",
            gateway_ref=None,
            created=joined - timedelta(hours=1),
        )
        put(
            db.orders,
            student=i,
            ref=f"TEST-ORDER-{i}",
            amount=fee,
            status="Paid" if paid else "Cancelled",
        )
        if paid:
            put(
                db.money,
                student=i,
                teacher=None,
                vehicle=None,
                kind="Payment",
                amount=fee,
                reference=f"TEST-PAY-{i}",
                method=method,
                note=f"Course order {i}",
                created=joined,
                details={},
            )
            lesson = day(j // 10, 7 + j % 6)
            done = lesson + timedelta(minutes=mins) < db.now()
            b = put(
                db.slots,
                student=i,
                teacher=teacher,
                vehicle=i,
                start=lesson,
                end=lesson + timedelta(minutes=mins),
                kind="Practical",
                status="Completed" if done else "Scheduled",
                details=dict(minutes=mins, ratings={s: 2 + j % 4 for s in skills}) if done else {},
            )
            put(
                db.ledger,
                student=i,
                booking=b,
                kind="Practical",
                available=-1,
                reserved=int(not done),
                consumed=int(done),
                reason="Completed" if done else "Reserved",
                created=day(-1),
            )
        q = questions[j % len(questions)].copy()
        if j >= len(questions):
            q["question"] = f"Practice set {j // len(questions) + 1}: " + q["question"]
        put(db.questions, **q)
        put(
            db.docs,
            owner=i,
            kind="Address proof",
            mime="application/pdf",
            content=document(i),
            reviewer=246,
            status="Verified",
        )
        put(
            db.notices,
            user=i,
            dedup=f"test-{i}",
            message=f"Test record {i}: {result}",
            seen=bool(j % 2),
            created=start + timedelta(hours=1),
            delivery="Sent",
        )
        put(db.audit, actor=i, event="register", target=str(i), details={}, created=u["created"])
        put(db.requests, key=f"test-command-{i}", result={"id": i})
        put(db.stream, user=i, topics=["licence.updated"])
        put(
            db.ai_conversations,
            user_id=i,
            title=f"Lesson enquiry {i}",
            created_at=day(-2),
            updated_at=day(-2),
        )
        put(
            db.ai_messages,
            conversation_id=i,
            user_id=i,
            role="user",
            content="When is my next lesson?",
            citations=[],
            source="user",
            created_at=day(-2),
        )
        for t in (db.sessions, db.resets):
            put(t, user=i, token=secrets.token_hex(32), expires=day(-5))
        put(
            db.email_otps,
            email=u["email"],
            purpose="register",
            token=secrets.token_hex(32),
            salt=secrets.token_hex(16),
            attempts=1,
            sent=day(-155),
            expires=day(-155, 10),
            user_id=i,
            used_at=day(-155) + timedelta(minutes=1),
            resend_count=0,
        )
        put(
            db.password_reset_tokens,
            user_id=i,
            email=u["email"],
            token_hash=secrets.token_hex(32),
            created_at=day(-8),
            expires_at=day(-8, 10),
            used_at=day(-8) + timedelta(minutes=2),
        )
    for j in range(200):
        ids = [(j + k) % 200 + 1 for k in range(10)]
        items = rows["questions"]
        results = [
            dict(
                topic=items[n - 1]["topic"],
                question=items[n - 1]["question"],
                correct=k < 6 + j % 5,
                explanation=items[n - 1]["explanation"],
            )
            for k, n in enumerate(ids)
        ]
        put(
            db.attempts,
            student=j + 1,
            created=day(-81),
            mode="Practice",
            items=ids,
            score=60 + 10 * (j % 5),
            results=results,
        )
    return rows


def validate(rows):
    local = sa.create_engine("sqlite://")
    with local.begin() as c:
        c.exec_driver_sql("PRAGMA foreign_keys=ON")
        db.meta.create_all(c)
        for t in db.meta.sorted_tables:
            c.execute(t.insert(), rows[t.name])
            size = c.scalar(sa.select(sa.func.count()).select_from(t))
            if not 200 <= size <= 250 or size != len(rows[t.name]):
                raise ValueError((t.name, size))
        assert not c.exec_driver_sql("PRAGMA foreign_key_check").all()
        assert not c.exec_driver_sql("""SELECT a.id FROM bookings a JOIN bookings b
            ON a.id<b.id AND a.start<b.end AND b.start<a.end AND
            (a.teacher=b.teacher OR a.vehicle=b.vehicle OR a.student=b.student)""").all()
        assert not c.exec_driver_sql("""SELECT b.id FROM bookings b JOIN licences l ON l.student=b.student
            WHERE b.kind='RTO' AND date(b.start) NOT BETWEEN date(l.issued,'+30 days') AND l.expiry""").all()


def literal(value):
    if value is None:
        return "NULL"
    if isinstance(value, int):
        return str(int(value))
    if isinstance(value, bytes):
        return "X'" + value.hex() + "'"
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    return "'" + str(value).replace(chr(92), chr(92) * 2).replace("'", "''") + "'"


def export(rows):
    model = sa.MetaData()
    for t in db.meta.sorted_tables:
        t.to_metadata(model, schema=SCHEMA)
    dialect = mysql.dialect()
    statements = [f"CREATE DATABASE `{SCHEMA}` CHARACTER SET utf8mb4"]
    inserts = []
    counts = []
    for table in model.sorted_tables:
        name = table.name
        path = f"`{SCHEMA}`.`{name}`"
        statements.append(str(sa.schema.CreateTable(table).compile(dialect=dialect)).strip())
        for ix in sorted(table.indexes, key=lambda ix: ix.name):
            statements.append(str(sa.schema.CreateIndex(ix).compile(dialect=dialect)))
        keys = list(rows[name][0])
        assert all(list(r) == keys for r in rows[name])
        cols = ",".join(f"`{k}`" for k in keys)
        vals = ["(" + ",".join(literal(r[k]) for k in keys) + ")" for r in rows[name]]
        inserts.append(f"INSERT INTO {path} ({cols}) VALUES\n" + ",\n".join(vals))
        counts.append(f"SELECT '{name}' AS table_name, COUNT(*) AS n FROM {path}")
    statements.append(
        f"CREATE TABLE {SCHEMA}.alembic_version (version_num VARCHAR(32) PRIMARY KEY)"
    )
    inserts.append(f"INSERT INTO {SCHEMA}.alembic_version VALUES ('008')")
    verify = "\nUNION ALL\n".join(counts)
    statements += ["START TRANSACTION", *inserts, "COMMIT", verify]
    OUT.mkdir(exist_ok=True)
    (OUT / "divora_loadtest.sql").write_text(";\n".join(statements) + ";\n", encoding="utf8")
    (OUT / "verify_loadtest.sql").write_text(verify + ";\n", encoding="utf8")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    key = OUT / "loadtest-password.txt"
    if not key.exists():
        key.write_text(secrets.token_urlsafe(20), encoding="ascii")
    rows = build(key.read_text(encoding="ascii").strip())
    validate(rows)
    export(rows)
    print(len(rows), "tables", sum(map(len, rows.values())), "rows")
