import csv
from collections import defaultdict
from datetime import datetime, timedelta
from decimal import Decimal
from io import BytesIO, StringIO

from fastapi.responses import Response
from reportlab.pdfgen.canvas import Canvas

from db import (
    check,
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

    charges = period(money, money.c.created)
    allmoney = rows(c, money)
    unpaid = defaultdict(Decimal)
    packages = {}
    for x in allmoney:
        if x["student"]:
            unpaid[x["student"]] += due([x])
        if x["kind"] == "Course":
            packages[x["student"]] = x["note"]

    def total(*k):
        return sum((x["amount"] for x in charges if x["kind"] in k), Decimal(0))

    enqs = period(leads, leads.c.created)
    converted = sum(e["status"] == "Converted" for e in enqs)
    admissions = period(enrol, enrol.c.created)
    bookings = period(slots, slots.c.start)
    used = [
        b for b in bookings if b["status"] in ("Scheduled", "Confirmed", "In Progress", "Completed")
    ]
    first = {}
    results = {
        r["booking"]: r["result"] for r in rows(c, tests) if r["result"] in ("Failed", "Passed")
    }
    for b in sorted(rows(c, slots, slots.c.kind == "RTO"), key=lambda b: b["start"]):
        if b["id"] in results:
            first.setdefault(b["student"], b)
    cohort = [results[b["id"]] for b in first.values() if start <= b["start"] < end]
    passed = cohort.count("Passed")
    cfg = get(c, settings, 1)["data"]
    vehicles = rows(c, fleet)
    teachers = rows(c, users, users.c.role == "Instructor")
    outages = rows(c, leave, leave.c.start < end, leave.c.end > start)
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
    today = now().date()
    current = rows(c, slots, slots.c.start >= today, slots.c.start < today + timedelta(days=1))
    chargesToday = rows(c, money, money.c.created >= today, money.c.kind == "Payment")

    def free(k, r):
        return (
            r.get("active", True)
            and r.get("status", "Available") == "Available"
            and r.get("profile", {}).get("from", 0)
            <= now().hour
            < r.get("profile", {}).get("to", 24)
            and not any(
                b[k] == r["id"]
                and b["start"] <= now() < b["end"]
                and b.get("status", "Scheduled") in ["Scheduled", "Confirmed", "In Progress"]
                for b in current + rows(c, leave)
            )
        )

    kpi = {
        "Active learners": len(rows(c, enrol, enrol.c.active)),
        "Admissions": len(admissions),
        "Classes today": len(current),
        "Completed": sum(b["status"] == "Completed" for b in bookings),
        "Pending enquiries": len(rows(c, leads, leads.c.status.not_in(["Converted", "Lost"]))),
        "Free instructors": sum(free("teacher", r) for r in teachers),
        "Free vehicles": sum(free("vehicle", r) for r in vehicles),
        "Maintenance": len(
            {
                r["vehicle"]
                for r in rows(c, leave)
                if r["vehicle"] and r["start"] <= now() < r["end"]
            }
        ),
        "Today INR": sum(x["amount"] for x in chargesToday),
        "Collected INR": total("Payment"),
        "Revenue INR": revenue,
        "Expenses INR": expenses,
        "Profit INR": revenue - expenses,
        "Outstanding INR": sum(max(x, 0) for x in unpaid.values()),
        "Unpaid learners": sum(x > 0 for x in unpaid.values()),
        "Upcoming tests": len(
            rows(
                c,
                slots,
                slots.c.kind == "RTO",
                slots.c.start >= now(),
                slots.c.status.in_(["Scheduled", "Confirmed"]),
            )
        ),
        "Expiring LL": len(
            rows(c, lic, lic.c.expiry.between(today, today + timedelta(days=cfg["expiry"])))
        ),
        "First pass %": pct(passed, len(cohort)),
        "Conversion %": pct(converted, len(enqs)),
        "Utilization %": pct(sum(duration(v["id"]) for v in vehicles), capacity),
        "Cancellations %": pct(sum("Cancelled" in b["status"] for b in bookings), len(bookings)),
        "Collection %": pct(
            total("Payment") - total("Refund"), revenue + total("Government", "Tax")
        ),
    }
    complete = {e["student"] for e in rows(c, enrol, enrol.c.active)}
    earned = defaultdict(int)
    required = defaultdict(int)
    for item in rows(c, ledger, ledger.c.kind == "Practical"):
        if item["reason"] == "Admission":
            required[item["student"]] += item["available"]
    for item in rows(c, slots, slots.c.kind == "Practical", slots.c.status == "Completed"):
        earned[item["student"]] += 1
    kpi["Completion %"] = pct(sum(earned[i] >= required[i] > 0 for i in complete), len(complete))
    kpi["Month revenue INR"] = sum(
        (
            x["amount"] * (-1 if x["kind"] in ["Discount", "Refund"] else 1)
            for x in allmoney
            if x["created"].date() >= today.replace(day=1)
            and x["kind"] in ("Course", "Extra", "Assistance", "Discount", "Refund")
        ),
        Decimal(0),
    )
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
