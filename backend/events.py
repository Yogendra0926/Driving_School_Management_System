"""Authorized invalidations. Payloads contain only topic names and stream versions."""

from db import add, docs, get, links, one, rows, slots, stream, users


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
        recipients.update(x["id"] for x in rows(c, users, users.c.active))
    topics = [event, "dashboard.refresh"]
    if action == "lesson":
        topics += ["attendance.updated"]
    if event == "lesson.completed":
        topics += ["performance.updated"]
    if action == "breakdown" and result.get("recovered"):
        topics += ["vehicle.reassigned"]
    for i in recipients:
        if i and one(c, users, users.c.id == i):
            add(c, stream, user=i, topics=topics)
