from math import ceil, cos, hypot, radians
from time import perf_counter


def distance(a, b):
    # Approximate local distance when both pickups use latitude,longitude.
    try:
        lat, lng = map(float, a.split(","))
        y, x = map(float, b.split(","))
        if not (abs(lat) <= 90 and abs(y) <= 90 and abs(lng) <= 180 and abs(x) <= 180):
            return 0
        return hypot(lat - y, (lng - x) * cos(radians(lat))) * 111
    except (ValueError, AttributeError):
        return 0


from collections import defaultdict
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from ortools.sat.python import cp_model

from db import (
    add,
    balance,
    change,
    check,
    course,
    courses,
    entry,
    fleet,
    get,
    leave,
    lic,
    lock,
    notify,
    now,
    one,
    queue,
    rows,
    sa,
    slots,
    tests,
    users,
)

live = ["Scheduled", "Confirmed", "In Progress"]


IST = ZoneInfo("Asia/Kolkata")


def parse(s):
    if not isinstance(s, str) or not s.strip():
        raise HTTPException(422, "Select a valid date and time")
    raw = s.strip()
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        d = datetime.fromisoformat(raw)
    except ValueError:
        raise HTTPException(422, "Use ISO date/time format (YYYY-MM-DDTHH:MM)")
    if d.tzinfo is not None:
        d = d.astimezone(IST).replace(tzinfo=None)
    # Trim accidental :00 seconds from browser datetime-local inputs, reject real seconds
    check(d.second == 0 and d.microsecond == 0, "Select exact minutes in IST", 422)
    return d


def late(start, current, limit):
    return start - current < timedelta(minutes=limit)


def overlaps(a, b, x, y):
    return a < y and b > x


class Planner:
    def __init__(self, c):
        self.c = c
        self.cfg = lock(c)
        self.staff = rows(c, users, users.c.role == "Instructor", users.c.active)
        self.cars = rows(c, fleet, fleet.c.status == "Available")
        cutoff = now() - timedelta(days=30)
        self.busy = rows(
            c,
            slots,
            slots.c.status.in_(live + ["Completed", "No Show"]),
            sa.or_(slots.c.status.in_(live), slots.c.end >= cutoff),
        )
        self.off = rows(c, leave, leave.c.end >= cutoff)
        self._course_cache = {}
        self._lic_cache = {}
        self._busy_by = {"teacher": defaultdict(list), "vehicle": defaultdict(list), "student": defaultdict(list)}
        for b in self.busy:
            if b.get("teacher"):
                self._busy_by["teacher"][b["teacher"]].append(b)
            if b.get("vehicle"):
                self._busy_by["vehicle"][b["vehicle"]].append(b)
            if b.get("student"):
                self._busy_by["student"][b["student"]].append(b)
        self._off_by = {"teacher": defaultdict(list), "vehicle": defaultdict(list)}
        for o in self.off:
            if o.get("teacher"):
                self._off_by["teacher"][o["teacher"]].append(o)
            if o.get("vehicle"):
                self._off_by["vehicle"][o["vehicle"]].append(o)

    def _get_course(self, q):
        s = q["student"]
        if q["kind"] == "Trial":
            cid = q["course"]
            key = ("c", cid)
            if key not in self._course_cache:
                self._course_cache[key] = get(self.c, courses, cid)
            return self._course_cache[key]
        key = ("s", s)
        if key not in self._course_cache:
            self._course_cache[key] = course(self.c, s)
        return self._course_cache[key]

    def _get_lic(self, s):
        if s not in self._lic_cache:
            self._lic_cache[s] = one(self.c, lic, lic.c.student == s)
        return self._lic_cache[s]

    def _add_busy_local(self, b):
        self.busy.append(b)
        if b.get("teacher"):
            self._busy_by["teacher"][b["teacher"]].append(b)
        if b.get("vehicle"):
            self._busy_by["vehicle"][b["vehicle"]].append(b)
        if b.get("student"):
            self._busy_by["student"][b["student"]].append(b)

    def _remove_busy_local(self, bid):
        self.busy = [b for b in self.busy if b["id"] != bid]
        for group in self._busy_by.values():
            for k in list(group.keys()):
                group[k] = [b for b in group[k] if b["id"] != bid]

    def choices(self, q, start, skip=0):
        s = q["student"]
        p = self._get_course(q)
        kind = q["kind"]
        end = start + timedelta(
            minutes={"Theory": 60, "Simulator": 30, "RTO": 60, "Trial": 30}.get(kind, p["minutes"])
        )
        past = [
            b
            for b in self._busy_by["student"].get(s, [])
            if b["kind"] == "Practical" and b["start"] < start
        ]
        prev = max(past, key=lambda b: b["start"], default={})

        def blocked(k, i):
            if not i:
                return False
            for b in self._busy_by[k].get(i, []):
                if b["id"] == skip:
                    continue
                km = distance(q.get("pickup"), b["details"].get("pickup"))
                buf = timedelta(
                    minutes=max(self.cfg["buffer"], ceil(3 * km)) if k != "student" else 0
                )
                if overlaps(start - buf, end + buf, b["start"], b["end"]):
                    return True
            if k in self._off_by:
                return any(
                    overlaps(start, end, b["start"], b["end"])
                    for b in self._off_by[k].get(i, [])
                )
            return False

        if (
            start < now()
            or start.hour < self.cfg["open"]
            or end > start.replace(hour=self.cfg["close"], minute=0)
        ):
            return [], "Outside school hours or in the past"
        if blocked("student", s):
            return [], "Learner already booked"
        if kind == "RTO":
            l = self._get_lic(s)
            if (
                not l
                or not l["issued"]
                or not l["issued"] + timedelta(days=30) <= start.date() <= l["expiry"]
            ):
                return [], "Outside learner licence validity or waiting period"

        def qualified(t):
            d = t["profile"] or {}
            t_from = int(d.get("from", self.cfg["open"]))
            t_to = int(d.get("to", self.cfg["close"]))
            t_skills = [str(sk).lower() for sk in d.get("skills", [])]
            return (
                (not q.get("strict") or t["id"] == q.get("teacher"))
                and (not q.get("female") or bool(d.get("female")))
                and p["kind"].lower() in t_skills
                and start >= start.replace(hour=t_from, minute=0)
                and end <= start.replace(hour=t_to, minute=0)
                and not blocked("teacher", t["id"])
            )

        teachers = [t["id"] for t in self.staff if qualified(t)]
        if not teachers:
            if q.get("female") and not any(t["profile"].get("female") for t in self.staff):
                return [], "No woman instructor is currently available for this course"
            if not any(
                p["kind"].lower() in [str(sk).lower() for sk in (t["profile"] or {}).get("skills", [])]
                for t in self.staff
            ):
                return [], f"No instructor is qualified for {p['kind']} lessons"
            if q.get("strict") and q.get("teacher"):
                return [], "Selected instructor is busy, on leave, outside shift, or not qualified"
            return [], "No instructor available during this shift or time (busy, on leave, or outside shift)"
        cars = [
            v["id"]
            for v in self.cars
            if v["kind"] == ("Simulator" if kind == "Simulator" else p["kind"])
            and (not q.get("vehicle") or v["id"] == q["vehicle"])
            and not blocked("vehicle", v["id"])
        ]
        if kind == "Theory":
            cars = [None]
        if not cars:
            return [], "Vehicle or simulator busy, incompatible or unavailable"

        def cost(t, v):
            t_busy = self._busy_by["teacher"].get(t, [])
            earlier = [b for b in t_busy if b["end"] <= start]
            last = max(earlier, key=lambda b: b["end"], default={"details": {}})
            travel = distance(last["details"].get("pickup"), q.get("pickup"))
            return (
                round(travel)
                + sum(b["start"].date() == start.date() for b in t_busy)
                + 10 * (t != q.get("teacher"))
                + 3 * (prev.get("teacher") != t)
                + (20 if kind == "RTO" else 2) * (prev.get("vehicle") != v)
            )

        return sorted([(cost(t, v), t, v, end) for t in teachers for v in cars]), ""

    def book(self, q, move=None):
        c = self.c
        s, k = q["student"], q["kind"]
        if k not in ("Trial", "RTO") and not move:
            check(balance(c, s, k) > 0, "No remaining " + k + " credits", 409)
        start = parse(q["start"])
        options, why = self.choices(q, start, move)
        if not options:
            alt = []
            # Search up to 7 days ahead in 30-minute steps (faster and covers weekends/outages)
            for i in range(1, 337):
                d = start + timedelta(minutes=i * 30)
                if d.hour < self.cfg["open"] or d.hour >= self.cfg["close"]:
                    continue
                if self.choices(q, d, move)[0]:
                    alt.append(d.isoformat(timespec="minutes"))
                if len(alt) == 4:
                    break
            raise HTTPException(409, dict(reason=why, alternatives=alt))
        _, t, v, end = options[0]
        data = dict(
            student=s,
            teacher=t,
            vehicle=v,
            start=start,
            end=end,
            status="Scheduled",
            kind=k,
            details={
                x: q[x] for x in ["female", "strict", "course", "pickup", "teacher"] if x in q
            },
        )
        if k == "RTO":
            previous = [
                b
                for b in self.busy
                if b["student"] == s and b["kind"] == "Practical" and b["start"] < start
            ]
            if previous:
                training = max(previous, key=lambda b: b["start"])["vehicle"]
                if training != v:
                    data["details"]["trainingVehicleReview"] = training
                    for u in self.staff:
                        if u["id"] == t:
                            notify(
                                c,
                                t,
                                "Test vehicle differs from training vehicle. Confirm with office.",
                            )
        if move:
            old = get(c, slots, move)
            if old["teacher"] != t:
                notify(c, old["teacher"], f"Booking #{move} moved to another instructor")
            change(c, slots, move, **data)
            self._remove_busy_local(move)
            i = move
        else:
            i = add(c, slots, **data)
            if k not in ("Trial", "RTO"):
                entry(c, s, k, -1, "Reserved", i, 1)
            if k == "RTO":
                add(c, tests, booking=i, result="Pending")
                c.execute(
                    lic.update().where(lic.c.student == s).values(status="Driving Test Scheduled")
                )
        self._add_busy_local(dict(id=i, **data))
        for u in [s, t]:
            notify(c, u, f"{k} · {start:%d %b %H:%M} IST · booking #{i}")
        return i

    def batch(self):
        c = self.c
        waiting = rows(c, queue, queue.c.status == "Waiting")
        model = cp_model.CpModel()
        intervals = {}
        variables = []
        for r in waiting[:50]:
            if balance(c, r["student"]) <= 0:
                continue
            q = dict(student=r["student"], kind="Practical", **r["details"])
            group = []
            for delay in (0, 45, 90, 135):
                start = r["start"] + timedelta(minutes=delay)
                for cost, t, v, end in self.choices(q, start)[0]:
                    x = model.NewBoolVar(str(len(variables)))
                    group.append(x)
                    variables.append(
                        (
                            x,
                            r,
                            dict(q, start=start.isoformat(), teacher=t, strict=True, vehicle=v),
                            100000 - r["id"] % 1000 - delay - cost,
                        )
                    )
                    for key in [("u", t), ("v", v), ("s", r["student"])]:
                        n = int((end - start).total_seconds() / 60) + self.cfg["buffer"]
                        intervals.setdefault(key, []).append(
                            model.NewOptionalFixedSizeIntervalVar(
                                int((start - datetime(2000, 1, 1)).total_seconds() / 60),
                                n,
                                x,
                                str(key),
                            )
                        )
            model.AddAtMostOne(group)
        for group in intervals.values():
            model.AddNoOverlap(group)
        model.Maximize(sum(x * w for x, _, _, w in variables))
        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = 5
        solver.parameters.num_search_workers = 2
        status = solver.Solve(model)
        done = []
        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            for x, r, q, _ in variables:
                if solver.Value(x) and balance(c, r["student"]) > 0:
                    booked = self.book(q)
                    # The solver fixed the allocation, not the learner's preference.
                    details = get(c, slots, booked)["details"]
                    details["strict"] = False
                    change(c, slots, booked, details=details)
                    done.append(booked)
                    change(c, queue, r["id"], status="Booked")
        return dict(bookings=done, waiting=len(waiting) - len(done))

    def recover(self, key, i, start, end, reason):
        clock = perf_counter()
        c = self.c
        check(end > start, "Invalid outage interval", 422)
        outage = dict(start=start, end=end, reason=reason, **{key: i})
        incident = add(c, leave, **outage)
        self.off.append(dict(teacher=None, vehicle=None) | outage)
        actions = []
        sent = 0
        for b in list(self.busy):
            if (
                b[key] != i
                or b["status"] not in live
                or not overlaps(start, end, b["start"], b["end"])
            ):
                continue
            q = b["details"] | dict(kind=b["kind"], student=b["student"])
            if key == "vehicle":
                q.update(teacher=b["teacher"], strict=True)
            else:
                q.update(vehicle=b["vehicle"])
            opts, _ = self.choices(q, b["start"], b["id"])
            action = dict(booking=b["id"], original=i, alternatives=[])
            recipients = {b["student"], b["teacher"]}
            if opts and b["status"] != "In Progress":
                _, t, v, _ = opts[0]
                b.update(teacher=t, vehicle=v)
                b["details"].pop("needsReview", None)
                change(c, slots, b["id"], teacher=t, vehicle=v, details=b["details"])
                action.update(replacement=b[key])
                recipients.add(t)
            elif b["status"] != "In Progress":
                for j in range(1, 97):
                    d = b["start"] + timedelta(minutes=15 * j)
                    if self.choices(q, d, b["id"])[0]:
                        action["alternatives"].append(d.isoformat())
                    if len(action["alternatives"]) == 3:
                        break
            if "replacement" not in action:
                change(c, slots, b["id"], details=b["details"] | {"needsReview": incident})
            actions.append(action)
            for u in recipients:
                sent += notify(
                    c,
                    u,
                    f"{reason} · #{b['id']} · "
                    + (
                        "Reassigned at same time"
                        if "replacement" in action
                        else "Staff confirmation needed"
                    ),
                )
        n = sum("replacement" in a for a in actions)
        return dict(
            incident=incident,
            affected=len(actions),
            recovered=n,
            unresolved=len(actions) - n,
            conflictsPrevented=n,
            notifications=sent,
            alternatives=sum(len(a["alternatives"]) for a in actions),
            milliseconds=round((perf_counter() - clock) * 1000),
            actions=actions,
        )


def transition(c, b, status, details, cfg):
    i, s = b["id"], b["student"]
    old = b["status"]
    check(old in live, "Booking already closed", 409)
    d = b["details"]
    if status == "Confirmed":
        check(old == "Scheduled", "Already checked in", 409)
    elif status == "In Progress":
        check(
            old != "In Progress" and b["start"] <= now() < b["end"],
            "Start during scheduled time",
            409,
        )
        check(
            not one(
                c,
                leave,
                sa.or_(
                    leave.c.teacher == b["teacher"],
                    leave.c.vehicle == b["vehicle"] if b["vehicle"] else False,
                ),
                leave.c.start < b["end"],
                leave.c.end > b["start"],
            ),
            "Resolve outage first",
            409,
        )
        d["started"] = now().isoformat()
    else:
        if status == "Completed":
            check(old == "In Progress", "Start lesson first", 409)
            d["minutes"] = max(
                0,
                int(
                    (min(now(), b["end"]) - datetime.fromisoformat(d["started"])).total_seconds()
                    / 60
                ),
            )
            d.update(details)
        elif status == "No Show":
            check(now() >= b["start"] and old != "In Progress", "Not eligible", 409)
        elif status == "Cancelled":
            check(old != "In Progress", "Lesson underway", 409)
            if late(b["start"], now(), cfg["late"]):
                status = "Late Cancelled"
        d["reason"] = details.get("reason", "")
        used = status in ("Completed", "Late Cancelled") or status == "No Show" and cfg["noShow"]
        if b["kind"] not in ("Trial", "RTO"):
            entry(c, s, b["kind"], int(not used), status, i, -1, int(used))
        elif b["kind"] == "RTO" and status != "Completed":
            c.execute(tests.update().where(tests.c.booking == i).values(result="Cancelled"))
    change(c, slots, i, status=status, details=d)
    for u in (s, b["teacher"]):
        notify(c, u, f"Booking #{i} · {status}")
    return status
