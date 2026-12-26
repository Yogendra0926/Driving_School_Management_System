from datetime import date, timedelta
from decimal import Decimal
from random import SystemRandom

from dateutil.relativedelta import relativedelta
from fastapi import HTTPException

import otp
from auth import account, hasher
from catalog import purchase
from db import (
    add,
    admit,
    attempts,
    balance,
    change,
    check,
    courses,
    docs,
    entry,
    fine,
    fleet,
    get,
    leads,
    lic,
    links,
    log,
    money,
    notices,
    notify,
    now,
    one,
    purchases,
    questions,
    queue,
    resets,
    rows,
    sessions,
    settings,
    slots,
    tests,
    tx,
    users,
)
from finance import due, payroll
from schedule import Planner, live, parse, transition
from seed import skills


def value(n):
    x = Decimal(str(n))
    check(
        x.is_finite() and 0 < x < 100000000 and x == x.quantize(Decimal(".01")),
        "Invalid amount",
        422,
    )
    return x


def valid(v, options):
    check(v in options, "Invalid selection", 422)
    return v


def enquiry(c, p, staff=False):
    import re

    phone = str(p["phone"]).strip()
    check(
        type(p["course"]) is int
        and all(
            isinstance(p.get(k, ""), str) and len(p.get(k, "")) <= limit
            for k, limit in [
                ("name", 150),
                ("email", 160),
                ("notes", 3000),
                ("pickup", 250),
                ("timing", 100),
                ("follow", 20),
                ("vehicleType", 80),
                ("preference", 150),
                ("licence", 150),
            ]
        ),
        "Invalid enquiry fields",
        422,
    )
    if not staff:
        p.pop("follow", None)
        p.pop("assigned", None)
    check(
        re.fullmatch(r"[6-9]\d{9}", phone) and p["name"].strip(),
        "Enter a name and 10 digit mobile number",
        422,
    )
    check(
        not one(c, leads, leads.c.phone == phone, leads.c.status != "Lost"),
        "Enquiry already exists for this phone",
        409,
    )
    return add(
        c,
        leads,
        name=p["name"],
        email=p.get("email", ""),
        phone=phone,
        course=p["course"],
        source=p["source"] if staff else "Website",
        status="New",
        details={
            k: p[k]
            for k in (
                "notes",
                "pickup",
                "preference",
                "timing",
                "trial",
                "licence",
                "follow",
                "assigned",
                "vehicleType",
            )
            if k in p
        },
        created=now(),
    )


def command(c, u, act, p, cfg):
    role = u["role"]
    for key, val in p.items():
        if key in ("id", "student", "teacher", "vehicle", "course", "parent") and val not in (
            None,
            "",
        ):
            check(type(val) is int and val > 0, "Invalid resource identifier", 422)
        if isinstance(val, str):
            check(len(val) <= 4000, "Text too long", 422)
        if (
            key
            in (
                "name",
                "phone",
                "pickup",
                "email",
                "emergency",
                "notes",
                "password",
                "feedback",
                "reason",
                "driver",
                "number",
                "dob",
                "follow",
                "model",
                "fuel",
                "transmission",
                "insurance",
                "service",
                "pollution",
            )
            and val is not None
        ):
            check(isinstance(val, str), "Expected text", 422)
    me = u["id"] or 0
    owner = role == "Owner"
    staff = role in ("Owner", "Office")
    i = int(p.get("id") or 0)
    s = int(p.get("student") or me)

    def learner():
        check(staff or (role == "Student" and s == me))
        check(get(c, users, s)["role"] == "Student", "Select a learner", 422)

    if act in ("buy", "confirmPurchase", "cancelPurchase"):
        return purchase(c, u, act, p, cfg)
    if act == "read":
        c.execute(notices.update().where(notices.c.user == me).values(seen=True))
    elif act == "profile":
        data = u["profile"] | {
            k: p[k] for k in ["pickup", "emergency", "reminders", "emailAlerts"] if k in p
        }
        if role == "Student":
            for field, choices in {
                "vehicleType": ["Car", "Scooter", "Undecided"],
                "licence": ["None", "Learner", "Full"],
                "timing": ["Morning", "Evening", "Flexible"],
            }.items():
                if p.get(field):
                    data[field] = valid(p[field], choices)
            for field in ("address", "emergencyName"):
                if p.get(field):
                    check(
                        isinstance(p[field], str) and len(p[field]) <= 250,
                        "Invalid profile field",
                        422,
                    )
                    data[field] = p[field]
            if p.get("dob"):
                check(
                    date(1900, 1, 1) <= date.fromisoformat(p["dob"]) < now().date(),
                    "Invalid date of birth",
                    422,
                )
                data["dob"] = p["dob"]
            if "female" in p:
                data["female"] = bool(p["female"])
        change(c, users, me, name=p["name"], phone=p["phone"], profile=data)
    elif act == "password":
        check(owner or i == me)
        check(10 <= len(p["password"]) <= 128, "Use 10–128 characters", 422)
        change(c, users, i, password=hasher.hash(p["password"]))
        otp.clear(c, get(c, users, i)["email"], "reset")
        c.execute(resets.delete().where(resets.c.user == i))
        c.execute(sessions.delete().where(sessions.c.user == i))
    elif act in ("book", "wait", "reschedule", "repeat"):
        learner()
        q = dict(
            student=s,
            start=p["start"],
            kind=valid(
                p.get("kind", "Practical"), ["Practical", "Theory", "Simulator", "RTO", "Trial"]
            ),
            teacher=p.get("teacher") or None,
            vehicle=p.get("vehicle") or None,
            strict=bool(p.get("strict")),
            female=bool(p.get("female")),
            pickup=p.get("pickup", ""),
        )
        check(not q["strict"] or q["teacher"], "Select a required instructor", 422)
        if q["kind"] == "Trial":
            check(staff)
            q["course"] = p["course"]
        if q["kind"] == "RTO":
            check(staff)
        if act == "wait":
            check(
                not one(c, queue, queue.c.student == s, queue.c.status == "Waiting"),
                "Already waiting",
                409,
            )
            return dict(
                id=add(
                    c,
                    queue,
                    student=s,
                    start=parse(q["start"]),
                    status="Waiting",
                    details={"female": q["female"]},
                )
            )
        plan = Planner(c)
        if act == "reschedule":
            b = get(c, slots, i)
            check(b["student"] == s and b["status"] in live[:2] and (staff or b["start"] > now()))
            q.update(kind=b["kind"])
            if b["kind"] == "Trial":
                q["course"] = b["details"]["course"]
            log(c, me, "Rescheduled", i, previous=str(b["start"]))
            return dict(id=plan.book(q, i))
        count = int(p.get("count", 1)) if act == "repeat" else 1
        check(1 <= count <= 20, "Select 1–20 sessions", 422)
        return dict(
            bookings=[
                plan.book(q | dict(start=(parse(q["start"]) + timedelta(days=n)).isoformat()))
                for n in range(count)
            ]
        )
    elif act == "lesson":
        b = get(c, slots, i)
        status = valid(
            p["status"],
            ["Confirmed", "In Progress", "Completed", "Cancelled", "School Cancelled", "No Show"],
        )
        check(
            staff
            or (role == "Instructor" and b["teacher"] == me)
            or (b["student"] == me and status == "Cancelled" and b["start"] > now())
        )
        d = {
            k: p[k]
            for k in [
                "reason",
                "practised",
                "feedback",
                "mistakes",
                "next",
                "driver",
                "ready",
                "ratings",
            ]
            if k in p
        }
        check(
            all(
                k in skills and type(v) is int and 1 <= v <= 5
                for k, v in d.get("ratings", {}).items()
            ),
            "Rate skills 1–5",
            422,
        )
        final = transition(c, b, status, d, cfg)
        if (
            final == "Completed"
            and b["kind"] == "Practical"
            and balance(c, b["student"]) == 0
            and not one(
                c,
                slots,
                slots.c.student == b["student"],
                slots.c.kind == "Practical",
                slots.c.status.in_(live),
            )
        ):
            notify(
                c,
                b["student"],
                "Practical lessons complete · Review progress with your instructor and share feedback.",
            )
        return dict(status=final)
    elif act == "handover":
        b = get(c, slots, i)
        check((staff or b["teacher"] == me) and b["status"] == "In Progress")
        d = b["details"]
        d.setdefault("handovers", []).append(
            dict(time=now().isoformat(), driver=valid(p["driver"], ["Learner", "Instructor"]))
        )
        change(c, slots, i, details=d)
    elif act in ("breakdown", "absence", "maintenance"):
        check(
            staff or role == "Instructor" and (act == "breakdown" or act == "absence" and me == i)
        )
        key = "teacher" if act == "absence" else "vehicle"
        if key == "teacher":
            check(get(c, users, i)["role"] == "Instructor")
        else:
            get(c, fleet, i)
        result = Planner(c).recover(
            key,
            i,
            parse(p["start"]),
            parse(p["end"]),
            dict(absence="Leave", breakdown="Breakdown", maintenance="Maintenance")[act],
        )
        if key == "teacher":
            notify(c, i, "Leave recorded · " + p["start"])
        return result
    elif act == "quiz":
        check(role == "Student")
        bank = rows(c, questions, questions.c.active)
        check(bank, "No questions", 409)
        items = SystemRandom().sample(bank, min(len(bank), 10))
        i = add(
            c,
            attempts,
            student=me,
            mode=valid(p["mode"], ["Practice", "Exam"]),
            created=now(),
            items=[x["id"] for x in items],
            results={},
        )
        return dict(
            id=i, items=[{k: x[k] for k in ("question", "choices", "topic")} for x in items]
        )
    elif act == "submit":
        a = get(c, attempts, i)
        check(a["student"] == me and a["score"] is None)
        answers = (
            p["answers"]
            if a["mode"] == "Practice" or now() - a["created"] <= timedelta(seconds=305)
            else []
        )
        result = []
        for j, k in enumerate(a["items"]):
            x = get(c, questions, k)
            result.append(
                dict(
                    topic=x["topic"],
                    question=x["question"],
                    correct=j < len(answers) and answers[j] == x["answer"],
                    explanation=x["explanation"],
                )
            )
        score = round(100 * sum(r["correct"] for r in result) / len(result))
        change(c, attempts, i, score=score, results=result)
        return dict(score=score, results=result)
    else:
        check(staff)
        if act == "enquiry":
            return dict(id=enquiry(c, p, True))
        if act in ("lead", "convert", "trial"):
            e = get(c, leads, i)
            if act == "lead":
                check(not e["student"], "Already converted", 409)
                status = valid(
                    p["status"],
                    [
                        "New",
                        "Contacted",
                        "Follow-up Scheduled",
                        "Trial Scheduled",
                        "Trial Completed",
                        "Interested",
                        "Lost",
                    ],
                )
                change(
                    c,
                    leads,
                    i,
                    status=status,
                    details=e["details"]
                    | {k: p[k] for k in ["notes", "follow", "assigned"] if k in p},
                )
                return dict(status=status, notes=p.get("notes", ""))
            if e["student"]:
                return dict(student=e["student"])
            email = e["email"] or p.get("email")
            check(email, "Email required", 422)
            s = e["details"].get("trialStudent")
            if not s:
                s = account(
                    c, email, p["password"], e["name"], phone=e["phone"], profile=e["details"]
                )
            if act == "trial":
                b = Planner(c).book(
                    dict(student=s, kind="Trial", course=e["course"], start=p["start"])
                )
                change(
                    c,
                    leads,
                    i,
                    status="Trial Scheduled",
                    details=e["details"] | dict(trialStudent=s),
                )
                return dict(booking=b)
            admit(c, s, e["course"])
            change(c, leads, i, status="Converted", student=s)
            return dict(student=s)
        if act == "enroll":
            admit(c, s, int(p["course"]), int(p.get("count", 1)))
        elif act == "batch":
            return Planner(c).batch()
        elif act in ("account", "shift"):
            r = valid(p["role"], ["Student", "Instructor", "Parent", "Office"])
            check(owner or r in ("Student", "Parent"))
            profile = {k: p[k] for k in ["pickup", "emergency"] if k in p}
            if r == "Instructor":
                profile.update(
                    {
                        "from": int(p["from"]),
                        "to": int(p["to"]),
                        "skills": p["skills"],
                        "female": bool(p.get("female")),
                        "rate": str(value(p["rate"])),
                    }
                )
                check(0 <= profile["from"] < profile["to"] <= 23, "Invalid shift", 422)
            if act == "shift":
                check(owner and get(c, users, i)["role"] == r == "Instructor")
                change(c, users, i, profile=profile)
            else:
                new = account(
                    c, p["email"], p["password"], p["name"], r, p.get("phone", ""), profile
                )
                if r == "Student" and p.get("course"):
                    admit(c, new, p["course"], int(p.get("count", 1)))
                return dict(id=new)
        elif act == "link":
            learner()
            check(get(c, users, p["parent"])["role"] == "Parent")
            add(c, links, student=s, parent=p["parent"])
        elif act == "verify":
            change(c, docs, i, reviewer=me, status=valid(p["status"], ["Verified", "Rejected"]))
        elif act == "licence":
            learner()
            l = one(c, lic, lic.c.student == s)
            issued = date.fromisoformat(p["issued"]) if p.get("issued") else l["issued"]
            expiry = (
                date.fromisoformat(p["expiry"])
                if p.get("expiry")
                else l["expiry"] or (issued + relativedelta(months=6) if issued else None)
            )
            check(not issued or issued <= now().date() and expiry > issued, "Check dates", 422)
            check(
                p["status"]
                not in [
                    "Eligible for Driving Test",
                    "Driving Test Scheduled",
                    "Reattempt Scheduled",
                ]
                or issued
                and issued + timedelta(days=30) <= now().date() <= expiry,
                "Check waiting period and expiry",
                409,
            )
            check(
                p["status"]
                in [
                    "Documents Pending",
                    "Documents Submitted",
                    "Verification Pending",
                    "Documents Verified",
                    "Learner Licence Applied",
                    "Learner Test Scheduled",
                    "Learner Test Passed",
                    "Learner Licence Issued",
                    "Waiting Period",
                    "Eligible for Driving Test",
                    "Driving Test Scheduled",
                    "Driving Test Failed",
                    "Reattempt Scheduled",
                    "Driving Test Passed",
                    "Licence Completed",
                ],
                "Unknown licence stage",
                422,
            )
            change(
                c,
                lic,
                l["id"],
                issued=issued,
                expiry=expiry,
                status=p["status"],
                details=l["details"] | {k: p[k] for k in ["number", "dob", "holder"] if k in p},
            )
            notify(c, s, "Licence · " + p["status"])
            return dict(student=s, status=p["status"])
        elif act == "result":
            t = get(c, tests, i)
            b = get(c, slots, t["booking"])
            check(
                t["result"] == "Pending" and b["status"] == "Completed",
                "Complete test session first",
                409,
            )
            result = valid(p["result"], ["Passed", "Failed"])
            change(c, tests, i, result=result)
            c.execute(
                lic.update()
                .where(lic.c.student == b["student"])
                .values(status="Driving Test " + result)
            )
            notify(
                c,
                b["student"],
                "Please review your course · Consider refresher training"
                if result == "Passed"
                else "Discuss extra lessons and reattempt with staff",
            )
        elif act == "vehicle":
            detail = {
                k: p[k]
                for k in [
                    "model",
                    "fuel",
                    "transmission",
                    "km",
                    "insurance",
                    "service",
                    "pollution",
                    "lastService",
                ]
                if k in p
            }
            if "km" in detail:
                check(int(detail["km"]) >= 0, "Invalid odometer", 422)
            if i:
                change(c, fleet, i, details=get(c, fleet, i)["details"] | detail)
            else:
                add(
                    c,
                    fleet,
                    name=p["name"],
                    registration=p["registration"],
                    kind=valid(p["kind"], ["Car", "Scooter", "Simulator"]),
                    status="Available",
                    details=detail,
                )
        elif act == "fine":
            at = parse(p["start"])
            b = one(
                c,
                slots,
                slots.c.vehicle == p["vehicle"],
                slots.c.start <= at,
                slots.c.end > at,
                slots.c.status.in_(["Completed", "In Progress"]),
            )
            return dict(
                id=add(
                    c,
                    fine,
                    vehicle=p["vehicle"],
                    booking=b and b["id"],
                    start=at,
                    amount=value(p["amount"]),
                    location=p["location"],
                    details=dict(status="Investigating", paid=False),
                ),
                session=b,
            )
        elif act == "investigate":
            change(
                c,
                fine,
                i,
                details=dict(
                    driver=p["driver"],
                    status=p["status"],
                    paid=p.get("paid", False),
                    evidence=p.get("evidence"),
                ),
            )
        elif act == "transaction":
            k = valid(
                p["kind"],
                [
                    "Payment",
                    "Refund",
                    "Discount",
                    "Government",
                    "Extra",
                    "Assistance",
                    "Fuel",
                    "Maintenance",
                    "Expense",
                    "Payroll",
                ],
            )
            check(owner or k not in ["Refund", "Discount", "Payroll", "Expense"])
            v = t = None
            detail = {}
            ref = p["reference"].strip()
            check(ref and not ref.startswith(("pay_", "Admission-")), "Use a unique reference", 422)
            if k in ("Fuel", "Maintenance", "Expense", "Payroll"):
                s = None
                if k in ("Fuel", "Maintenance"):
                    v = int(p["vehicle"])
                    detail = dict(km=p.get("km"), litres=p.get("litres"))
            else:
                learner()
            if k == "Payroll":
                t = p["teacher"]
                day = date.fromisoformat(p["day"])
                check(day <= now().date(), "Cannot post future payroll", 422)
                ref = f"Wage-{t}-{day}"
                mins, wage = payroll(
                    rows(
                        c,
                        slots,
                        slots.c.teacher == t,
                        slots.c.start >= day,
                        slots.c.start < day + timedelta(days=1),
                    ),
                    get(c, users, t)["profile"]["rate"],
                )
                adjustment = Decimal(str(p.get("adjustment") or 0))
                amount = value(wage + adjustment)
                detail = dict(day=str(day), minutes=mins, adjustment=str(adjustment))
            elif k == "Extra":
                count = int(p["count"])
                amount = value(Decimal(str(cfg["extra"])) * count)
                entry(c, s, "Practical", count, "Extra")
            else:
                amount = value(p["amount"])
            if k in ("Payment", "Refund", "Discount"):
                history = rows(c, money, money.c.student == s)
                maximum = (
                    due(history)
                    if k != "Refund"
                    else sum(
                        x["amount"] * (1 if x["kind"] == "Payment" else -1)
                        for x in history
                        if x["kind"] in ("Payment", "Refund")
                    )
                )
                check(amount <= maximum, "Exceeds available balance", 409)
            method = valid(p.get("method", "Cash"), ["Cash", "UPI", "Card", "Local demo"])
            idx = tx(c, k, amount, ref, s, t, v, method, p.get("note", ""), **detail)
            if s:
                notify(c, s, f"{k} · INR {amount}")
            return dict(transaction=idx)
        else:
            check(owner)
            if act == "activate":
                check(me != i)
                change(c, users, i, active=not get(c, users, i)["active"])
                c.execute(sessions.delete().where(sessions.c.user == i))
            elif act == "course":
                check(
                    not one(c, purchases, purchases.c.course == i, purchases.c.status == "Pending"),
                    "Resolve pending orders before editing this course",
                    409,
                )
                credits = {k: int(p[k]) for k in ["Practical", "Theory", "Simulator", "Assistance"]}
                check(
                    min(credits.values()) >= 0 and 10 <= int(p["minutes"]) <= 120,
                    "Check duration and credits",
                    422,
                )
                change(
                    c, courses, i, price=value(p["price"]), minutes=p["minutes"], credits=credits
                )
            elif act == "settings":
                check(
                    int(p["tax"]) == cfg["tax"]
                    or not one(c, purchases, purchases.c.status == "Pending"),
                    "Resolve pending orders before changing GST",
                    409,
                )
                cfg.update(
                    {
                        k: int(p[k])
                        for k in [
                            "open",
                            "close",
                            "buffer",
                            "late",
                            "expiry",
                            "extra",
                            "tax",
                            "threshold",
                        ]
                    }
                )
                cfg.update(
                    noShow=bool(p.get("noShow")),
                    weights=[int(p[k]) for k in ["skillWeight", "mockWeight", "completionWeight"]],
                )
                check(
                    0 <= cfg["open"] < cfg["close"] <= 23
                    and sum(cfg["weights"]) == 100
                    and min(cfg["weights"]) >= 0
                    and min(cfg[k] for k in ("buffer", "late", "expiry", "extra", "tax")) >= 0
                    and cfg["tax"] <= 100,
                    "Invalid settings",
                    422,
                )
                change(c, settings, 1, data=cfg)
            elif act == "question":
                if i:
                    change(c, questions, i, active=False)
                else:
                    add(
                        c,
                        questions,
                        question=p["question"],
                        choices=[p["first"], p["second"]],
                        topic=p["topic"],
                        answer=valid(p["answer"], [0, 1]),
                        explanation=p["explanation"],
                        active=True,
                    )
            else:
                raise HTTPException(404, "Unknown command")
    return {}
