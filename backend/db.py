import os
import time
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo

import sqlalchemy as sa
from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv(Path(__file__).resolve().parents[1] / ".local" / "brevo.env")
load_dotenv()
env = os.getenv
url = env("DATABASE_URL", "")
prod = env("APP_ENV") == "production"
demo = env("DEMO_MODE") == "true" and env("APP_ENV") in ("development", "demo")
secret = env("JWT_SECRET_KEY", "")
if (
    not url.startswith("mysql+pymysql://")
    or len(secret) < 32
    or (demo and len(env("DEMO_PASSWORD", "")) < 10)
):
    raise RuntimeError("Check DATABASE_URL, JWT_SECRET_KEY and DEMO_PASSWORD")

engine = sa.create_engine(
    url,
    pool_pre_ping=False,
    pool_size=15,
    max_overflow=25,
    pool_timeout=15,
    pool_recycle=900,
    isolation_level="READ COMMITTED",
    hide_parameters=True,
    connect_args={"connect_timeout": 10, "read_timeout": 30, "write_timeout": 30},
)


@sa.event.listens_for(engine, "checkin")
def _on_checkin(dbapi_conn, connection_record):
    connection_record.info["last_used"] = time.monotonic()


@sa.event.listens_for(engine, "checkout")
def _on_checkout(dbapi_conn, connection_record, connection_proxy):
    last = connection_record.info.get("last_used")
    # Only ping connections idle for >60s to avoid ~95ms TiDB round-trip on every request
    if last is not None and (time.monotonic() - last) > 60:
        try:
            cursor = dbapi_conn.cursor()
            cursor.execute("SELECT 1")
            cursor.close()
        except Exception:
            raise sa.exc.DisconnectionError()
meta = sa.MetaData()
S = sa.String(180)
D = sa.DateTime
I = sa.Integer
M = sa.Numeric(14, 2)
J = sa.JSON


def now():
    return datetime.now(ZoneInfo("Asia/Kolkata")).replace(tzinfo=None, microsecond=0)


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)


def table(tablename, **fields):
    columns = [sa.Column("id", I, primary_key=True)]
    for k, v in fields.items():
        if isinstance(v, sa.Column):
            columns.append(v)
            v.name = k
            v.key = k
        else:
            columns.append(sa.Column(k, v, nullable=False))
    return sa.Table(tablename, meta, *columns)


def fk(t, optional=False):
    return sa.Column(I, sa.ForeignKey(t + ".id"), nullable=optional, index=True)


def unique():
    return sa.Column(S, unique=True, nullable=False)


def stamp():
    return sa.Column(D, index=True, nullable=False)


settings = table("settings", data=J)
users = table(
    "users",
    email=unique(),
    name=S,
    role=S,
    password=S,
    active=sa.Boolean,
    phone=S,
    profile=J,
    created=stamp(),
    is_email_verified=sa.Column(sa.Boolean, nullable=True),
    email_verified_at=sa.Column(D, nullable=True),
    password_changed_at=sa.Column(D, nullable=True),
)
sessions = table("sessions", user=fk("users"), token=unique(), expires=D)
courses = table("courses", name=unique(), price=M, kind=S, minutes=I, credits=J)
leads = table(
    "enquiries",
    name=S,
    phone=sa.Column(S, index=True),
    email=S,
    course=fk("courses"),
    status=S,
    source=S,
    details=J,
    student=fk("users", True),
    created=stamp(),
)
links = table("guardians", parent=fk("users"), student=fk("users"))
sa.UniqueConstraint(links.c.parent, links.c.student)
enrol = table(
    "enrollments", student=fk("users"), course=fk("courses"), created=stamp(), active=sa.Boolean
)
fleet = table("vehicles", name=unique(), registration=unique(), kind=S, status=S, details=J)
leave = table(
    "outages",
    teacher=fk("users", True),
    vehicle=fk("vehicles", True),
    start=stamp(),
    end=stamp(),
    reason=S,
)
slots = table(
    "bookings",
    student=fk("users"),
    teacher=fk("users"),
    vehicle=fk("vehicles", True),
    start=stamp(),
    end=stamp(),
    status=S,
    kind=S,
    details=J,
)
ledger = table(
    "ledger",
    student=fk("users"),
    booking=fk("bookings", True),
    kind=S,
    available=I,
    reserved=I,
    consumed=I,
    reason=S,
    created=stamp(),
)
queue = table("waitlist", student=fk("users"), start=stamp(), status=S, details=J)
lic = table(
    "licences",
    student=fk("users"),
    status=S,
    issued=sa.Column(sa.Date),
    expiry=sa.Column(sa.Date, index=True),
    details=J,
)
sa.UniqueConstraint(lic.c.student)
tests = table("rto_tests", booking=fk("bookings"), result=S)
sa.UniqueConstraint(tests.c.booking)
questions = table(
    "questions",
    topic=S,
    question=sa.Text,
    choices=J,
    answer=I,
    explanation=sa.Text,
    active=sa.Boolean,
)
attempts = table(
    "attempts", student=fk("users"), created=stamp(), mode=S, items=J, score=sa.Column(I), results=J
)
money = table(
    "transactions",
    student=fk("users", True),
    teacher=fk("users", True),
    vehicle=fk("vehicles", True),
    kind=S,
    amount=M,
    reference=unique(),
    method=S,
    note=S,
    created=stamp(),
    details=J,
)
docs = table(
    "documents",
    owner=fk("users"),
    kind=S,
    mime=S,
    content=sa.LargeBinary(length=5000000),
    reviewer=fk("users", True),
    status=S,
)
fine = table(
    "fines",
    vehicle=fk("vehicles"),
    booking=fk("bookings", True),
    start=D,
    amount=M,
    location=S,
    details=J,
)
notices = table(
    "notifications",
    user=fk("users"),
    dedup=unique(),
    message=sa.Text,
    seen=sa.Boolean,
    created=stamp(),
    delivery=S,
)
audit = table("audit", actor=fk("users", True), event=S, target=S, details=J, created=stamp())
requests = table("commands", key=unique(), result=J)
stream = table("event_stream", user=fk("users"), topics=J)
orders = table("orders", student=fk("users"), ref=unique(), amount=M, status=S)
resets = table("password_resets", user=fk("users"), token=unique(), expires=D)
sa.UniqueConstraint(resets.c.user)
email_otps = table(
    "email_otps",
    email=S,
    purpose=sa.String(16),
    token=S,
    salt=S,
    attempts=I,
    sent=D,
    expires=stamp(),
    user_id=fk("users", True),
    used_at=sa.Column(D, nullable=True),
    resend_count=sa.Column(I, nullable=False, server_default="0", default=0),
)
sa.UniqueConstraint(email_otps.c.email, email_otps.c.purpose)
password_reset_tokens = table(
    "password_reset_tokens",
    user_id=fk("users"),
    email=sa.Column(S, index=True, nullable=False),
    token_hash=sa.Column(sa.String(128), unique=True, nullable=False),
    created_at=sa.Column(D, nullable=False),
    expires_at=stamp(),
    used_at=sa.Column(D, nullable=True),
)
ai_conversations = table(
    "ai_conversations",
    user_id=fk("users"),
    title=S,
    created_at=stamp(),
    updated_at=D,
)
ai_messages = table(
    "ai_messages",
    conversation_id=fk("ai_conversations"),
    user_id=fk("users"),
    role=sa.String(20),
    content=sa.Text,
    citations=J,
    source=S,
    created_at=stamp(),
)
purchases = table(
    "course_purchases",
    student=fk("users"),
    course=fk("courses"),
    units=I,
    total=M,
    amount=M,
    method=S,
    status=S,
    gateway_ref=sa.Column(S, unique=True),
    created=stamp(),
)

# Composite indexes for scheduling, availability, finance, and role lookups
sa.Index("ix_bookings_student_status_start", slots.c.student, slots.c.status, slots.c.start)
sa.Index("ix_bookings_teacher_status_start", slots.c.teacher, slots.c.status, slots.c.start)
sa.Index("ix_bookings_vehicle_status_start", slots.c.vehicle, slots.c.status, slots.c.start)
sa.Index("ix_bookings_start_end", slots.c.start, slots.c.end)
sa.Index("ix_money_student_kind", money.c.student, money.c.kind)
sa.Index("ix_money_teacher_kind", money.c.teacher, money.c.kind)
sa.Index("ix_licences_status_expiry", lic.c.status, lic.c.expiry)
sa.Index("ix_vehicles_status", fleet.c.status)
sa.Index("ix_users_role_active", users.c.role, users.c.active)


def rows(c, t, *where):
    return [dict(r) for r in c.execute(sa.select(t).where(*where)).mappings()]


def one(c, t, *where):
    r = c.execute(sa.select(t).where(*where).limit(1)).mappings().first()
    return dict(r) if r else None


def check(ok, msg="Permission denied", code=403):
    if not ok:
        raise HTTPException(code, msg)


def get(c, t, i):
    r = one(c, t, t.c.id == i)
    check(r, "Record not found", 404)
    return r


def add(c, t, **data):
    return c.execute(t.insert().values(**data)).inserted_primary_key[0]


def change(c, t, i, **data):
    c.execute(t.update().where(t.c.id == i).values(**data))


def lock(c):
    if c.dialect.name == "sqlite":
        # Acquire a genuine SQLite write lock for the transaction (no Python RLock deadlocks).
        c.execute(sa.text("UPDATE settings SET data = data WHERE id = 1"))
        return c.execute(sa.select(settings.c.data).where(settings.c.id == 1)).scalar_one()
    return c.execute(
        sa.select(settings.c.data).where(settings.c.id == 1).with_for_update()
    ).scalar_one()


def log(c, actor, event, target="", **details):
    return add(
        c, audit, actor=actor, event=event, target=str(target), details=details, created=now()
    )


def notify(c, user, message, key=None):
    key = key or os.urandom(16).hex()
    if c.dialect.name == "mysql":
        res = c.execute(
            notices.insert()
            .prefix_with("IGNORE")
            .values(
                user=user,
                message=message,
                dedup=key,
                created=now(),
                seen=False,
                delivery="Local inbox",
            )
        )
        return res.rowcount or 0
    if one(c, notices, notices.c.dedup == key):
        return 0
    add(
        c,
        notices,
        user=user,
        message=message,
        dedup=key,
        created=now(),
        seen=False,
        delivery="Local inbox",
    )
    return 1


def balance(c, student, kind="Practical"):
    return (
        c.scalar(
            sa.select(sa.func.sum(ledger.c.available)).where(
                ledger.c.student == student, ledger.c.kind == kind
            )
        )
        or 0
    )


def entry(c, student, kind, n, reason, booking=None, reserved=0, consumed=0):
    add(
        c,
        ledger,
        student=student,
        kind=kind,
        available=n,
        reserved=reserved,
        consumed=consumed,
        booking=booking,
        reason=reason,
        created=now(),
    )


def course(c, student):
    e = one(c, enrol, enrol.c.student == student, enrol.c.active)
    check(e, "Enrollment required", 409)
    return get(c, courses, e["course"])


def tx(
    c,
    kind,
    amount,
    ref,
    student=None,
    teacher=None,
    vehicle=None,
    method="",
    note="",
    created=None,
    **details,
):
    return add(
        c,
        money,
        kind=kind,
        amount=amount,
        reference=ref,
        student=student,
        teacher=teacher,
        vehicle=vehicle,
        method=method,
        note=note,
        created=created or now(),
        details=details,
    )


def admit(c, student, package, count=1, when=None, *, checkout_id=None):
    pending = one(c, purchases, purchases.c.student == student, purchases.c.status == "Pending")
    check(
        not pending or pending["id"] == checkout_id,
        "Resolve the student's pending course order first",
        409,
    )
    check(not one(c, enrol, enrol.c.student == student, enrol.c.active), "Already enrolled", 409)
    p = get(c, courses, package)
    check(
        get(c, users, student)["role"] == "Student"
        and (count == 1 or (1 <= count <= 100 and p["name"].startswith("Refresher"))),
        "Invalid enrollment",
        422,
    )
    i = add(c, enrol, student=student, course=package, created=when or now(), active=True)
    for k, n in p["credits"].items():
        entry(c, student, k, n * count, "Admission")
    tx(c, "Course", p["price"] * count, f"Admission-{i}", student, note=p["name"], created=when)
    tax = get(c, settings, 1)["data"]["tax"]
    if tax:
        tx(
            c,
            "Tax",
            (p["price"] * count * tax / 100).quantize(Decimal(".01")),
            f"Tax-{i}",
            student,
            note=str(tax) + "%",
            created=when,
        )
    add(c, lic, student=student, status="Documents Pending", details={})
    notify(c, student, "Enrollment confirmed · " + p["name"])
