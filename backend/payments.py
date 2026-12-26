import hmac
import json

import httpx
from fastapi import HTTPException

from auth import APIRouter, Request, current, limit
from catalog import complete, pending
from db import (
    add,
    change,
    check,
    engine,
    env,
    lock,
    log,
    money,
    notify,
    one,
    orders,
    purchases,
    rows,
    tx,
)
from finance import due

router = APIRouter(prefix="/api")


def verify(body, signature, variable):
    secret = env(variable)
    check(
        secret
        and hmac.compare_digest(hmac.digest(secret.encode(), body, "sha256").hex(), signature),
        "Invalid signature",
    )


def gateway(method, path, **params):
    key = env("RAZORPAY_KEY_ID", "")
    check(
        key.startswith("rzp_test_") and env("RAZORPAY_KEY_SECRET"), "Test gateway unavailable", 503
    )
    try:
        response = httpx.request(
            method,
            "https://api.razorpay.com/v1/" + path,
            auth=(key, env("RAZORPAY_KEY_SECRET")),
            timeout=10,
            **params,
        )
        response.raise_for_status()
        return response.json()
    except httpx.HTTPError:
        raise HTTPException(502, "Test gateway did not respond")


@router.post("/order")
def order(r: Request):
    with engine.begin() as c:
        u = current(c, r)
        check(u["role"] == "Student")
        limit("gateway" + str(u["id"]), 4)
        lock(c)
        item = pending(c, u["id"])
        if item:
            check(item["method"] == "Razorpay test", "Payment arranged at the school", 409)
            amount = item["amount"]
            if item["gateway_ref"]:
                return dict(
                    key=env("RAZORPAY_KEY_ID"),
                    order_id=item["gateway_ref"],
                    currency="INR",
                    amount=int(amount * 100),
                )
        else:
            amount = due(rows(c, money, money.c.student == u["id"]))
        check(amount > 0, "No balance due", 409)
        payload = gateway("POST", "orders", json=dict(amount=int(amount * 100), currency="INR"))
        add(c, orders, ref=payload["id"], student=u["id"], amount=amount, status="Created")
        if item:
            change(c, purchases, item["id"], gateway_ref=payload["id"])
        return dict(
            key=env("RAZORPAY_KEY_ID"),
            order_id=payload["id"],
            currency="INR",
            amount=payload["amount"],
        )


def settle(c, x):
    lock(c)
    o = one(c, orders, orders.c.ref == x["order_id"])
    check(
        o
        and x["currency"] == "INR"
        and x["amount"] == o["amount"] * 100
        and x["status"] == "captured",
        "Not a matching capture",
        409,
    )
    if o["status"] != "Paid":
        item = one(c, purchases, purchases.c.gateway_ref == o["ref"])
        if item:
            check(item["student"] == o["student"] and item["amount"] == o["amount"])
            complete(c, item, x["id"], "Razorpay test")
        else:
            tx(c, "Payment", o["amount"], x["id"], o["student"], method="Razorpay test")
        change(c, orders, o["id"], status="Paid")
        notify(c, o["student"], "Razorpay test payment captured")
        log(c, None, "payment.received", o["id"])
    return {"ok": True}


@router.post("/verify")
def checkout(r: Request, p: dict):
    with engine.begin() as c:
        u = current(c, r)
        o = one(c, orders, orders.c.ref == p["razorpay_order_id"])
        check(o and o["student"] == u["id"])
        pid = p["razorpay_payment_id"]
        verify((o["ref"] + "|" + pid).encode(), p["razorpay_signature"], "RAZORPAY_KEY_SECRET")
        x = gateway("GET", "payments/" + pid)
        check(x["order_id"] == o["ref"] and x["id"] == pid)
        return settle(c, x)


@router.post("/webhook")
async def webhook(r: Request):
    body = await r.body()
    verify(body, r.headers.get("x-razorpay-signature", ""), "RAZORPAY_WEBHOOK_SECRET")
    event = json.loads(body)
    if event["event"] == "payment.captured":
        with engine.begin() as c:
            return settle(c, event["payload"]["payment"]["entity"])
    return {"ignored": True}
