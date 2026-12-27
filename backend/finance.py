import csv
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from decimal import Decimal
from io import BytesIO, StringIO

import sqlalchemy as sa
from fastapi.responses import Response
from reportlab.pdfgen.canvas import Canvas

from db import (
    check,
    engine,
    enrol,
    fleet,
    get,
    leads,
    leave,
    ledger,
    lic,
    money,
    now,
    rows,
    settings,
    slots,
    tests,
    users,
)

signs = {
    "Course": 1,
    "Extra": 1,
    "Government": 1,
    "Assistance": 1,
    "Tax": 1,
    "Discount": -1,
    "Payment": -1,
    "Refund": 1,
}


def due(items):
    return sum((x["amount"] * signs.get(x["kind"], 0) for x in items), Decimal(0))


def payroll(lessons, rate):
    mins = sum(b["details"].get("minutes", 0) for b in lessons if b["status"] == "Completed")
    return mins, (Decimal(mins) * Decimal(str(rate)) / 60).quantize(Decimal(".01"))


def pct(a, b):
    return round(a * 100 / b, 1) if b else 0


def metrics(c, start, end):
    start = datetime.fromisoformat(start)
    end = datetime.fromisoformat(end) + timedelta(days=1)
    check(0 < (end - start).days <= 366, "Choose up to one year", 422)

    def period(t, col):
        return rows(c, t, col >= start, col < end)

    today = now().date()
    today_dt = datetime.combine(today, datetime.min.time())
    tomorrow_dt = today_dt + timedelta(days=1)
    month_start_date = today.replace(day=1)
    current_dt = now()

    def _run_q(fn):
        def _w():
            with engine.connect() as conn:
                return fn(conn)

        return _w

    with ThreadPoolExecutor(max_workers=12) as pool:
        futs = {
            "allmoney": pool.submit(_run_q(lambda conn: rows(conn, money))),
            "enqs": pool.submit(_run_q(lambda conn: rows(conn, leads, leads.c.created >= start, leads.c.created < end))),
            "admissions": pool.submit(_run_q(lambda conn: rows(conn, enrol, enrol.c.created >= start, enrol.c.created < end))),
            "bookings": pool.submit(_run_q(lambda conn: rows(conn, slots, slots.c.start >= start, slots.c.start < end))),
            "tests": pool.submit(_run_q(lambda conn: rows(conn, tests))),
            "rto_slots": pool.submit(_run_q(lambda conn: rows(conn, slots, slots.c.kind == "RTO"))),
            "cfg": pool.submit(_run_q(lambda conn: get(conn, settings, 1)["data"])),
            "vehicles": pool.submit(_run_q(lambda conn: rows(conn, fleet))),
            "teachers": pool.submit(_run_q(lambda conn: rows(conn, users, users.c.role == "Instructor"))),
            "all_outages": pool.submit(_run_q(lambda conn: rows(conn, leave))),
            "current": pool.submit(_run_q(lambda conn: rows(conn, slots, slots.c.start >= today_dt, slots.c.start < tomorrow_dt))),
            "active_enrols": pool.submit(_run_q(lambda conn: rows(conn, enrol, enrol.c.active))),
            "pending_enq_count": pool.submit(
                _run_q(
                    lambda conn: conn.scalar(
                        sa.select(sa.func.count())
                        .select_from(leads)
                        .where(leads.c.status.not_in(["Converted", "Lost"]))
                    )
                    or 0
                )
            ),
            "upcoming_tests_count": pool.submit(
                _run_q(
                    lambda conn: conn.scalar(
                        sa.select(sa.func.count())
                        .select_from(slots)
                        .where(
                            slots.c.kind == "RTO",
                            slots.c.start >= current_dt,
                            slots.c.status.in_(["Scheduled", "Confirmed"]),
                        )
                    )
                    or 0
                )
            ),
            "required_rows": pool.submit(
                _run_q(
                    lambda conn: conn.execute(
                        sa.select(ledger.c.student, sa.func.sum(ledger.c.available))
                        .where(ledger.c.kind == "Practical", ledger.c.reason == "Admission")
                        .group_by(ledger.c.student)
                    ).all()
                )
            ),
            "earned_rows": pool.submit(
                _run_q(
                    lambda conn: conn.execute(
                        sa.select(slots.c.student, sa.func.count())
                        .where(slots.c.kind == "Practical", slots.c.status == "Completed")
                        .group_by(slots.c.student)
                    ).all()
                )
            ),
        }
        res = {k: f.result() for k, f in futs.items()}

    allmoney = res["allmoney"]
    charges = [x for x in allmoney if start <= x["created"] < end]
    unpaid = defaultdict(Decimal)
    packages = {}
    chargesToday = []
    month_revenue = Decimal(0)
    for x in allmoney:
        if x["student"]:
            unpaid[x["student"]] += due([x])
        if x["kind"] == "Course":
            packages[x["student"]] = x["note"]
        if x["created"] >= today_dt and x["kind"] == "Payment":
            chargesToday.append(x)
        if x["created"].date() >= month_start_date and x["kind"] in (
            "Course",
            "Extra",
            "Assistance",
            "Discount",
            "Refund",
        ):
            month_revenue += x["amount"] * (-1 if x["kind"] in ("Discount", "Refund") else 1)

    def total(*k):
        return sum((x["amount"] for x in charges if x["kind"] in k), Decimal(0))

    enqs = res["enqs"]
    converted = sum(e["status"] == "Converted" for e in enqs)
    admissions = res["admissions"]
    bookings = res["bookings"]
    used = [
        b for b in bookings if b["status"] in ("Scheduled", "Confirmed", "In Progress", "Completed")
    ]
    first = {}
    results = {
        r["booking"]: r["result"] for r in res["tests"] if r["result"] in ("Failed", "Passed")
    }
    for b in sorted(res["rto_slots"], key=lambda b: b["start"]):
        if b["id"] in results:
            first.setdefault(b["student"], b)
    cohort = [results[b["id"]] for b in first.values() if start <= b["start"] < end]
    passed = cohort.count("Passed")
    cfg = res["cfg"]
    vehicles = res["vehicles"]
    teachers = res["teachers"]
    all_outages = res["all_outages"]
    outages = [r for r in all_outages if r["start"] < end and r["end"] > start]
    days = [start + timedelta(days=n) for n in range((end - start).days)]

    def hours(v):
        n = 0
        for d in days:
            a = d.replace(hour=cfg["open"])
            z = d.replace(hour=cfg["close"])
            for r in sorted(outages, key=lambda x: x["start"]):
                if r["vehicle"] == v and a < r["end"] and z > r["start"]:
                    n += max(0, (r["start"] - a).total_seconds())
                    a = max(a, r["end"])
            n += max(0, (z - a).total_seconds())
        return n / 3600

    def duration(v):
        return sum(
            (b["end"] - b["start"]).total_seconds() / 3600 for b in used if b["vehicle"] == v
        )

    capacity = sum(hours(v["id"]) for v in vehicles)
    revenue = total("Course", "Extra", "Assistance") - total("Discount", "Refund")
    expenses = total("Fuel", "Maintenance", "Expense", "Payroll")
    current = res["current"]
    busy_now_or_out = current + all_outages

    def free(k, r):
        return (
            r.get("active", True)
            and r.get("status", "Available") == "Available"
            and r.get("profile", {}).get("from", 0)
            <= current_dt.hour
            < r.get("profile", {}).get("to", 24)
            and not any(
                b[k] == r["id"]
                and b["start"] <= current_dt < b["end"]
                and b.get("status", "Scheduled") in ["Scheduled", "Confirmed", "In Progress"]
                for b in busy_now_or_out
            )
        )

    active_enrols = res["active_enrols"]
    pending_enq_count = res["pending_enq_count"]
    upcoming_tests_count = res["upcoming_tests_count"]
    expiring_ll_count = c.scalar(
        sa.select(sa.func.count())
        .select_from(lic)
        .where(lic.c.expiry.between(today, today + timedelta(days=cfg["expiry"])))
    ) or 0

    kpi = {
        "Active learners": len(active_enrols),
        "Admissions": len(admissions),
        "Classes today": len(current),
        "Completed": sum(b["status"] == "Completed" for b in bookings),
        "Pending enquiries": pending_enq_count,
        "Free instructors": sum(free("teacher", r) for r in teachers),
        "Free vehicles": sum(free("vehicle", r) for r in vehicles),
        "Maintenance": len(
            {
                r["vehicle"]
                for r in all_outages
                if r["vehicle"] and r["start"] <= current_dt < r["end"]
            }
        ),
        "Today INR": sum(x["amount"] for x in chargesToday),
        "Collected INR": total("Payment"),
        "Revenue INR": revenue,
        "Expenses INR": expenses,
        "Profit INR": revenue - expenses,
        "Outstanding INR": sum(max(x, 0) for x in unpaid.values()),
        "Unpaid learners": sum(x > 0 for x in unpaid.values()),
        "Upcoming tests": upcoming_tests_count,
        "Expiring LL": expiring_ll_count,
        "First pass %": pct(passed, len(cohort)),
        "Conversion %": pct(converted, len(enqs)),
        "Utilization %": pct(sum(duration(v["id"]) for v in vehicles), capacity),
        "Cancellations %": pct(sum("Cancelled" in b["status"] for b in bookings), len(bookings)),
        "Collection %": pct(
            total("Payment") - total("Refund"), revenue + total("Government", "Tax")
        ),
    }
    complete = {e["student"] for e in active_enrols}
    earned = defaultdict(int)
    required = defaultdict(int)
    for sid, amt in res["required_rows"]:
        required[sid] = int(amt or 0)
    for sid, cnt in res["earned_rows"]:
        earned[sid] = int(cnt or 0)
    kpi["Completion %"] = pct(sum(earned[i] >= required[i] > 0 for i in complete), len(complete))
    kpi["Month revenue INR"] = month_revenue
    charts = {}

    def point(chart, key, value):
        group = charts.setdefault(chart, {})
        group[key] = group.get(key, 0) + value

    for d in days:
        for label in ["Revenue", "Admissions", "Maintenance", "Fuel"]:
            point(label, d.strftime("%d %b"), 0)
    for x in charges:
        k = x["kind"]
        day = x["created"].strftime("%d %b")
        if k == "Payment":
            point("Collections", x["method"], x["amount"])
        if k in ("Fuel", "Maintenance"):
            point(k, day, x["amount"])
        if k in ("Course", "Extra", "Assistance", "Discount", "Refund"):
            value = x["amount"] * (-1 if k in ("Discount", "Refund") else 1)
            point("Revenue", day, value)
            point("Courses", packages.get(x["student"], "Other"), value)
    for a in admissions:
        point("Admissions", a["created"].strftime("%d %b"), 1)
    for e in enqs:
        point("Pipeline", e["status"], 1)
    for t in teachers:
        point("Workload", t["name"], sum(b["teacher"] == t["id"] for b in used))
    for v in vehicles:
        i = v["id"]
        point("Utilization", v["name"], pct(duration(i), hours(i)))
        point(
            "Breakdowns",
            v["name"],
            sum(r["vehicle"] == i and r["reason"] == "Breakdown" for r in outages),
        )
        point(
            "Cost per km",
            v["name"],
            round(
                sum((x["amount"] for x in allmoney if x["vehicle"] == i), Decimal(0))
                / max(1, int(v["details"].get("km") or 1)),
                2,
            ),
        )
    charts["First attempt"] = {"Passed": passed, "Failed": len(cohort) - passed}
    return dict(
        kpi=kpi, charts=charts, period=f"{start.date()} to {end.date() - timedelta(days=1)}"
    )


def rupees(n):
    whole, fraction = f"{Decimal(n):.2f}".split(".")
    groups = [whole[-3:]]
    whole = whole[:-3]
    while whole:
        groups.insert(0, whole[-2:])
        whole = whole[:-2]
    return "INR " + ",".join(groups) + "." + fraction


def report(title, lines, fmt):
    if fmt == "csv":
        f = StringIO()
        w = csv.writer(f)
        for line in lines:
            w.writerow(
                ["'" + str(x) if str(x).startswith(("=", "+", "-", "@")) else x for x in line]
            )
        data = f.getvalue().encode("utf-8-sig")
    else:
        f = BytesIO()
        p = Canvas(f, pagesize=(595, 842))
        for i, row in enumerate(lines):
            if i % 31 == 0:
                if i:
                    p.showPage()
                p.setFillColorRGB(0.06, 0.1, 0.21)
                p.rect(0, 735, 595, 107, fill=1)
                p.setFillColorRGB(1, 1, 1)
                p.setFont("Helvetica-Bold", 20)
                p.drawString(38, 793, "Drivora   /   FirstGear Pune")
                p.setFont("Helvetica", 13)
                p.drawString(38, 758, title)
                p.setFillColorRGB(0.14, 0.19, 0.30)
                p.setFont("Helvetica", 10)
                p.drawString(38, 32, "School records     /     " + str(now()) + " IST")
            y = 700 - i % 31 * 21
            p.drawString(38, y, str(row[0])[:45])
            p.drawRightString(555, y, "   ".join(map(str, row[1:]))[:55])
            p.setStrokeColorRGB(0.9, 0.92, 0.96)
            p.line(38, y - 6, 555, y - 6)
        p.save()
        data = f.getvalue()
    return Response(
        data,
        media_type="text/csv" if fmt == "csv" else "application/pdf",
        headers={"Content-Disposition": f'attachment; filename="drivora.{fmt}"'},
    )
