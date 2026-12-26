from datetime import timedelta

from argon2 import PasswordHasher

from bank import bank
from db import (
    add,
    admit,
    attempts,
    change,
    check,
    courses,
    demo,
    engine,
    entry,
    env,
    fleet,
    leads,
    leave,
    lic,
    links,
    lock,
    log,
    meta,
    notify,
    now,
    one,
    questions,
    queue,
    rows,
    settings,
    slots,
    tests,
    tx,
    users,
)

skills = [
    "Steering control",
    "Braking",
    "Clutch control",
    "Gear shifting",
    "Reverse parking",
    "Parallel parking",
    "Hill start",
    "Traffic awareness",
    "Lane discipline",
    "Mirror usage",
    "Road safety",
    "Confidence",
]
names = [
    "Ananya Patil",
    "Rohan Joshi",
    "Meera Singh",
    "Vikram Rao",
    "Neha Desai",
    "Amit Kale",
    "Sana Khan",
    "Arjun Shah",
    "Priya More",
    "Dev Nair",
]


def catalog(c):
    return [
        add(
            c,
            courses,
            name=name,
            price=price,
            kind="Scooter" if i == 0 else "Car",
            minutes=mins,
            credits=dict(
                Practical=count,
                Theory=int(i != 3),
                Simulator=4 if i in (1, 2) else 0,
                Assistance=int(i == 2),
            ),
        )
        for i, (name, price, mins, count) in enumerate(
            [
                ("Two-Wheeler", 3500, 30, 10),
                ("Car Learner", 7500, 45, 20),
                ("Car + Licence", 10500, 45, 20),
                ("Refresher", 700, 60, 1),
            ]
        )
    ]


def seed(c, reset=False):
    check(
        demo and engine.url.database in ("drivora_demo", "drivora_test"),
        "Only designated demo databases",
    )
    lock(c)
    if reset:
        for t in reversed(meta.sorted_tables):
            if t != settings:
                c.execute(t.delete())
        change(
            c,
            settings,
            1,
            data=dict(
                open=6,
                close=20,
                buffer=0,
                late=180,
                noShow=True,
                extra=450,
                tax=0,
                expiry=7,
                weights=[60, 25, 15],
                threshold=3,
            ),
        )
    if one(c, users):
        return
    today = now().replace(hour=0, minute=0, second=0)

    def day(n, h=0, m=0):
        return today + timedelta(days=n, hours=h, minutes=m)

    password = PasswordHasher().hash(env("DEMO_PASSWORD"))
    people = []

    def user(name, role, login, **profile):
        people.append(
            dict(
                name=name,
                role=role,
                email=login + "@drivora.test",
                phone=f"98000{len(people):05}",
                active=True,
                password=password,
                profile=profile,
                created=day(-90),
            )
        )

    user("Aarav Kulkarni", "Owner", "owner")
    for n in range(2):
        user(["Isha Roy", "Kabir Shah"][n], "Office", f"office{n + 1}")
    for n, name in enumerate(names):
        user(
            name,
            "Instructor",
            f"coach{n + 1}",
            **{
                "from": 6 if n < 5 else 13,
                "to": 14 if n < 5 else 20,
                "skills": ["Car", "Scooter"],
                "female": n in [0, 2, 4, 6, 8],
                "rate": 300,
            },
        )
    for n in range(120):
        user(
            "Rahul Mehta"
            if n == 0
            else names[n % 10].split()[0]
            + " "
            + [
                "Raut",
                "Seth",
                "Verma",
                "Bose",
                "Paul",
                "Shinde",
                "Jain",
                "Bhat",
                "Garg",
                "Naik",
                "Rai",
                "Sen",
            ][n // 10],
            "Student",
            f"student{n + 1}",
            pickup=["Baner", "Kothrud", "Wakad", "Aundh"][n % 4],
        )
    for n in range(5):
        user(f"Guardian {n + 1}", "Parent", f"parent{n + 1}")
    c.execute(users.insert(), people)
    ids = {u["email"].split("@")[0]: u["id"] for u in rows(c, users)}
    ss = [ids[f"student{i + 1}"] for i in range(120)]
    ts = [ids[f"coach{i + 1}"] for i in range(10)]
    for n in range(5):
        add(c, links, parent=ids[f"parent{n + 1}"], student=ss[n])
    ps = catalog(c)
    vs = []
    for kind, num in [("Car", 12), ("Scooter", 6), ("Simulator", 2)]:
        for n in range(num):
            vs.append(
                add(
                    c,
                    fleet,
                    name=f"{kind} {n + 1}",
                    kind=kind,
                    registration=f"MH12DG{1000 + len(vs)}",
                    status="Available",
                    details=dict(
                        model={
                            "Car": "Maruti Swift · Dual control",
                            "Scooter": "Honda Activa",
                            "Simulator": "Training rig",
                        }[kind],
                        fuel="Petrol" if kind != "Simulator" else "Electric",
                        transmission="Manual" if kind == "Car" else "Automatic",
                        km=8210 + n * 150,
                        insurance=str(day(4 + n * 8).date()),
                        service=str(day(n * 3).date()),
                    ),
                )
            )
    add(c, leave, teacher=ts[4], start=day(1), end=day(2), reason="Leave")
    add(c, leave, vehicle=vs[1], start=day(1), end=day(2), reason="Maintenance")
    c.execute(questions.insert(), list(bank()))
    for n, s in enumerate(ss):
        idx = 2 if n < 40 else n % 4
        when = day(-max(14 if n == 0 else 0, n % 45), 6)
        admit(c, s, ps[idx], when=when)
        price = [3500, 7500, 10500, 700][idx]
        if n % 5 != 4:
            tx(
                c,
                "Payment",
                price // 2 if n % 3 == 0 else price,
                f"TX-{n + 1}",
                s,
                method=["UPI", "Card", "Cash"][n % 3],
                created=when,
            )
        if n < 40:
            c.execute(
                lic.update()
                .where(lic.c.student == s)
                .values(
                    status="Learner Licence Issued",
                    issued=day(-175 + n * 3).date(),
                    expiry=day(5 + n * 3).date(),
                )
            )
            add(
                c,
                attempts,
                student=s,
                mode="Practice",
                created=day(-1),
                items=[],
                score=60 + n % 5 * 10,
                results={},
            )
        if 10 <= n < 25:
            add(c, queue, student=s, start=day(1, 7), status="Waiting", details={})

    def lesson(n, t, v, start, completed=True, kind="Practical", seq=0):
        d = (
            dict(
                minutes=45,
                ratings={
                    k: (
                        2
                        if n == 0 and k in ("Reverse parking", "Hill start")
                        else min(5, 2 + (seq + n) % 3)
                    )
                    for k in skills
                },
                feedback="Practise slow manoeuvres with your instructor.",
                driver="Learner",
            )
            if completed
            else {}
        )
        i = add(
            c,
            slots,
            student=ss[n],
            teacher=ts[t],
            vehicle=vs[v],
            start=start,
            end=start + timedelta(minutes=45 if kind == "Practical" else 60),
            kind=kind,
            status="Completed" if completed else "Scheduled",
            details=d,
        )
        if kind == "Practical":
            entry(
                c,
                ss[n],
                kind,
                -1,
                "Completed" if completed else "Reserved",
                i,
                int(not completed),
                int(completed),
            )
        return i

    for j in range(12):
        lesson(0, 0, 0, day(j - 12, 7), seq=j)
    for n in range(2, 30):
        lesson(n, n % 5, n % 10, day(-1, 8 + n // 5))
    for j in range(8):
        lesson(j + 1, j % 4, 6, day(1, 6 + j), False)
    for j in range(10):
        lesson(25 + j, j, 10 if j == 6 else j, day(0, 7 + j if j < 5 else 9 + j), False)
    for j in range(6):
        b = lesson(12 + j, j % 5, 5, day(-3, 7 + j), True, "RTO")
        add(c, tests, booking=b, result="Failed" if j % 3 == 0 else "Passed")
        for k in ["Fuel", "Maintenance"]:
            tx(c, k, 800 + j * 80, k + str(j), vehicle=vs[j], created=day(-j * 3), litres=10)
    for j in range(200):
        converted = 0 < j <= 60
        p = people[13 + j - 1] if converted else None
        add(
            c,
            leads,
            name=p["name"] if p else ("Rahul Sharma" if j == 0 else names[j % 10]),
            email=p["email"] if p else f"lead{j}@example.test",
            phone=p["phone"] if p else f"91000{j:05}",
            course=ps[2 if not j or j <= 40 else (j - 1) % 4],
            source=["Website", "WhatsApp", "Phone", "Walk-in", "Referral"][j % 5],
            status="Converted"
            if converted
            else ["New", "Contacted", "Interested", "Lost", "Follow-up Scheduled"][j % 5],
            details=dict(
                notes="Nervous beginner · trial requested" if j == 0 else "",
                trial=j == 0,
                follow=str(day(j % 8).date()),
            ),
            student=ss[j - 1] if converted else None,
            created=day(-j % 50 - 49 if j else 0, 8),
        )
    notify(c, ids["owner"], "Welcome to FirstGear · Demo data loaded")
    log(c, None, "dashboard.refresh")


if __name__ == "__main__":
    import sys

    if demo:
        with engine.begin() as c:
            seed(c, "--reset-demo" in sys.argv)
