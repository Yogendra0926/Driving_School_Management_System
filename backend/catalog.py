"""Student choices and school-confirmed payments share admission and ledger rules."""

import secrets
from datetime import date, datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal

from fastapi import APIRouter, Request

from auth import current, limit
from db import (
    add,
    admit,
    balance,
    change,
    check,
    courses,
    demo,
    engine,
    enrol,
    env,
    get,
    money,
    notify,
    now,
    one,
    purchases,
    rows,
    tx,
    users,
)
from schedule import Planner

router = APIRouter(prefix="/api")


def price(package, units, rate):
    base = package["price"] * units
    return base + (base * rate / 100).quantize(Decimal(".01"))


def pending(c, uid):
    return one(c, purchases, purchases.c.student == uid, purchases.c.status == "Pending")


def complete(c, item, reference, method):
    uid = item["student"]
    check(item["status"] == "Pending", "Order already resolved", 409)
    check(not one(c, money, money.c.reference == reference), "Payment already recorded", 409)
    admit(c, uid, item["course"], item["units"], checkout_id=item["id"])
    tx(
        c,
        "Payment",
        item["amount"],
        reference,
        uid,
        method=method,
        note="Course order " + str(item["id"]),
    )
    change(c, purchases, item["id"], status="Enrolled")
    notify(c, uid, f"Payment recorded · INR {item['amount']} · {method}")


def purchase(c, u, action, p, cfg):
    uid = u["id"]
    if action == "buy":
        check(u["role"] == "Student")
        check(
            not pending(c, uid) and not one(c, enrol, enrol.c.student == uid, enrol.c.active),
            "You already have a course or a pending order",
            409,
        )
        package = get(c, courses, p["course"])
        units = p.get("units", 1)
        refresher = package["name"].startswith("Refresher")
        check(
            type(units) is int and 1 <= units <= (100 if refresher else 1),
            "Invalid lesson quantity",
            422,
        )
        check(
            not refresher or p.get("licensed") is True,
            "Confirm you already hold a driving licence",
            422,
        )
        total = price(package, units, cfg["tax"])
        check(
            total == Decimal(str(p["total"])),
            "Price changed. Refresh courses and review the new total.",
            409,
        )
        amount = (
            (total / 2).quantize(Decimal(".01"), rounding=ROUND_HALF_UP)
            if p.get("half") is True
            else total
        )
        method = p["method"]
        check(
            method in ["Cash", "UPI", "Card"]
            or (demo and method == "Local demo")
            or (
                demo
                and method == "Razorpay test"
                and env("RAZORPAY_KEY_ID", "").startswith("rzp_test_")
                and env("RAZORPAY_KEY_SECRET")
            ),
            "Unavailable payment method",
            422,
        )
        i = add(
            c,
            purchases,
            student=uid,
            course=package["id"],
            units=units,
            total=total,
            amount=amount,
            method=method,
            status="Pending",
            created=now(),
        )
        if method == "Local demo":
            complete(c, get(c, purchases, i), "DEMO-" + secrets.token_hex(12), method)
        else:
            notify(c, uid, "Course request saved · " + package["name"] + " · payment pending")
            if method != "Razorpay test":
                for person in rows(c, users, users.c.active, users.c.role.in_(["Owner", "Office"])):
                    notify(
                        c,
                        person["id"],
                        f"Course order #{i} · {package['name']} · verify payment in Finance",
                    )
        return dict(order=i, student=uid, method=method)
    item = get(c, purchases, p["id"])
    staff = u["role"] in ("Owner", "Office")
    check(staff or item["student"] == uid)
    check(
        item["status"] == "Pending" and not item["gateway_ref"],
        "Order closed or awaiting gateway confirmation",
        409,
    )
    if action == "cancelPurchase":
        change(c, purchases, item["id"], status="Cancelled")
        notify(c, item["student"], "Course request cancelled")
    else:
        check(staff and item["method"] in ["Cash", "UPI", "Card"])
        ref = p["reference"].strip()
        check(
            0 < len(ref) <= 120
            and not ref.startswith(("pay_", "Admission-", "Tax-", "Wage-", "DEMO-")),
            "Enter a unique receipt reference",
            422,
        )
        complete(c, item, ref, item["method"])
    return dict(order=item["id"], student=item["student"])


@router.get("/availability")
def availability(r: Request, day: date, female: bool = False):
    with engine.connect() as c:
        u = current(c, r)
        check(u["role"] == "Student")
        limit("availability:" + str(u["id"]), 30)
        check(day >= now().date(), "Choose today or a future date", 422)
        if balance(c, u["id"]) <= 0:
            return {"times": [], "reason": "No remaining practical credits"}
        plan = Planner(c)
        if not plan.staff:
            return {
                "times": [],
                "reason": "No instructors have been added yet. Contact the office.",
            }
        query = dict(
            student=u["id"], kind="Practical", female=female, pickup=u["profile"].get("pickup", "")
        )
        start = datetime.combine(day, datetime.min.time()).replace(hour=plan.cfg["open"])
        end = start.replace(hour=plan.cfg["close"])
        times = []
        while start < end:
            if plan.choices(query, start)[0]:
                times.append(start.strftime("%H:%M"))
            start += timedelta(minutes=15)
        return {
            "times": times,
            "reason": "No matching practical lessons. Try a different date or instructor preference.",
        }
