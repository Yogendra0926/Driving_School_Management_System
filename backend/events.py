"""Authorized invalidations. Payloads contain only topic names and stream versions."""

import threading
import sqlalchemy as sa
from db import add, docs, get, links, rows, slots, stream, users

_WS_LOCK = threading.Lock()
_WS_VERSION = {"__staff__": 0}


def bump_ws_version(user_ids=None, include_staff: bool = True):
    with _WS_LOCK:
        if include_staff:
            _WS_VERSION["__staff__"] = _WS_VERSION.get("__staff__", 0) + 1
        if user_ids:
            for uid in user_ids:
                _WS_VERSION[uid] = _WS_VERSION.get(uid, 0) + 1


def get_ws_version(user_id: int, role: str) -> tuple[int, int]:
    with _WS_LOCK:
        staff_v = _WS_VERSION.get("__staff__", 0) if role in ("Owner", "Office") else 0
        user_v = _WS_VERSION.get(user_id, 0)
        return (staff_v, user_v)


def broadcast(c, u, action, p, result, event):
    recipients = {u["id"]}
    learners = set()
    if (
        action
        in ("book", "wait", "repeat", "reschedule", "enroll", "licence", "link", "transaction")
        and p.get("student")
        and p.get("kind") not in ("Fuel", "Maintenance", "Payroll", "Expense")
    ):
        learners.add(int(p["student"]))
    if result.get("student"):
        learners.add(int(result["student"]))
    if action in ("submit", "profile"):
        learners.add(u["id"])
    ids = result.get("bookings", []) + [x["booking"] for x in result.get("actions", [])]
    if action in ("lesson", "reschedule", "handover"):
        ids.append(p["id"])
    if action == "trial" and "booking" in result:
        ids.append(result["booking"])
    if action == "verify":
        recipients.add(get(c, docs, p["id"])["owner"])
    if action == "link":
        recipients.add(p["parent"])
    if action == "transaction" and p.get("kind") == "Payroll":
        recipients.add(p["teacher"])
    if ids:
        for b in rows(c, slots, slots.c.id.in_(ids)):
            learners.add(b["student"])
            recipients.add(b["teacher"])
    if learners:
        recipients.update(learners)
        recipients.update(x["parent"] for x in rows(c, links, links.c.student.in_(learners)))
    if action in ("settings", "course", "vehicle", "shift"):
        recipients.update(
            r[0] for r in c.execute(sa.select(users.c.id).where(users.c.active))
        )
    topics = [event, "dashboard.refresh"]
    if action == "lesson":
        topics += ["attendance.updated"]
    if event == "lesson.completed":
        topics += ["performance.updated"]
    if action == "breakdown" and result.get("recovered"):
        topics += ["vehicle.reassigned"]
    clean_ids = {int(i) for i in recipients if i}
    if clean_ids:
        valid_ids = [
            r[0] for r in c.execute(sa.select(users.c.id).where(users.c.id.in_(clean_ids)))
        ]
        if valid_ids:
            c.execute(stream.insert(), [{"user": uid, "topics": topics} for uid in valid_ids])
        bump_ws_version(valid_ids, include_staff=True)
    else:
        bump_ws_version(include_staff=True)
