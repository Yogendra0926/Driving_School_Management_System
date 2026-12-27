"""Real-time vehicle/instructor availability, student/admin lesson endpoints, and reassignment."""

from datetime import date, datetime, time, timedelta

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from auth import current, limit
from db import (
    balance,
    change,
    check,
    course,
    courses,
    demo,
    engine,
    enrol,
    fleet,
    get,
    leave,
    lic,
    links,
    lock,
    log,
    notify,
    now,
    one,
    rows,
    settings,
    slots,
    users,
)
from schedule import Planner, late, live, overlaps, transition

router = APIRouter(prefix="/api", tags=["Scheduling & Availability"])


def _safe_instructor(t):
    p = t.get("profile") or {}
    return {
        "id": t["id"],
        "name": t["name"],
        "shift_from": int(p.get("from", 6)),
        "shift_to": int(p.get("to", 20)),
        "shift": f"{int(p.get('from', 6)):02d}:00 – {int(p.get('to', 20)):02d}:00",
        "skills": p.get("skills", []),
        "female": bool(p.get("female")),
        "experience": p.get("experience", "Certified driving instructor"),
        "specialization": ", ".join(p.get("skills", [])) or "General driving",
        "supports_pickup": True,
    }


def _safe_vehicle(v):
    d = v.get("details") or {}
    return {
        "id": v["id"],
        "name": v["name"],
        "registration": v["registration"],
        "kind": v["kind"],
        "base_status": v["status"],
        "model": d.get("model", f"{v['kind']} training vehicle"),
        "fuel": d.get("fuel", ""),
        "transmission": d.get("transmission", "Manual" if v["kind"] == "Car" else "Automatic"),
        "dual_control": v["kind"] == "Car",
        "supports_pickup": v["kind"] == "Car",
    }


def _resolve_course_and_duration(c, user, course_id=None, kind="Practical"):
    selected = None
    if course_id:
        selected = get(c, courses, course_id)
    elif user["role"] == "Student":
        en = one(c, enrol, enrol.c.student == user["id"], enrol.c.active)
        if en:
            selected = get(c, courses, en["course"])
    if not selected:
        all_courses = rows(c, courses)
        selected = all_courses[0] if all_courses else None
    default_minutes = selected["minutes"] if selected else 45
    duration = {"Theory": 60, "Simulator": 30, "RTO": 60, "Trial": 30}.get(kind, default_minutes)
    return selected, duration


def _resource_status_at(kind, rid, start, end, busy_rows, outage_rows, base_status="Available"):
    if base_status != "Available":
        return base_status
    for o in outage_rows:
        if o.get(kind) == rid and overlaps(start, end, o["start"], o["end"]):
            reason = (o.get("reason") or "Unavailable").lower()
            if "breakdown" in reason:
                return "Breakdown"
            if "maint" in reason or "service" in reason:
                return "Under maintenance"
            if "leave" in reason or "absent" in reason:
                return "On leave"
            return "Unavailable"
    for b in busy_rows:
        if b.get(kind) == rid and b["status"] in live and overlaps(start, end, b["start"], b["end"]):
            return "Booked"
    return "Available"


def _parse_window(target_day: date, start_time: str | None, duration_min: int, cfg: dict):
    current_dt = now()
    if start_time:
        hh, mm = map(int, start_time.strip()[:5].split(":"))
        start = datetime.combine(target_day, time(hh, mm))
    else:
        default_hour = cfg["open"]
        start = datetime.combine(target_day, time(default_hour, 0))
        if target_day == current_dt.date() and start < current_dt:
            next_min = ((current_dt.minute // 30) + 1) * 30
            start = current_dt.replace(minute=0, second=0, microsecond=0) + timedelta(
                minutes=next_min
            )
    end = start + timedelta(minutes=duration_min)
    return start, end


def _next_vehicle_slot(v, target_day, duration_min, cfg, busy_rows, outage_rows):
    current_dt = now()
    start = datetime.combine(target_day, time(cfg["open"], 0))
    close_dt = datetime.combine(target_day, time(cfg["close"], 0))
    for _ in range(4):
        cursor = start
        while cursor + timedelta(minutes=duration_min) <= close_dt:
            if cursor >= current_dt:
                st = _resource_status_at(
                    "vehicle",
                    v["id"],
                    cursor,
                    cursor + timedelta(minutes=duration_min),
                    busy_rows,
                    outage_rows,
                    v["status"],
                )
                if st == "Available":
                    return cursor.isoformat(timespec="minutes")
            cursor += timedelta(minutes=30)
        start += timedelta(days=1)
        close_dt += timedelta(days=1)
    return None


def _instructor_slots_on_day(t, target_day, duration_min, cfg, busy_rows, outage_rows):
    current_dt = now()
    p = t.get("profile") or {}
    t_from = max(cfg["open"], int(p.get("from", cfg["open"])))
    t_to = min(cfg["close"], int(p.get("to", cfg["close"])))
    cursor = datetime.combine(target_day, time(t_from, 0))
    end_limit = datetime.combine(target_day, time(t_to, 0))
    available = []
    while cursor + timedelta(minutes=duration_min) <= end_limit:
        if cursor >= current_dt:
            st = _resource_status_at(
                "teacher",
                t["id"],
                cursor,
                cursor + timedelta(minutes=duration_min),
                busy_rows,
                outage_rows,
                "Available",
            )
            if st == "Available":
                available.append(cursor.strftime("%H:%M"))
        cursor += timedelta(minutes=30)
    return available


@router.get("/availability/vehicles")
def available_vehicles(
    r: Request,
    day: date | None = None,
    start_time: str | None = None,
    course_id: int | None = None,
    category: str | None = None,
    pickup: bool = False,
    kind: str = "Practical",
):
    with engine.connect() as c:
        u = current(c, r)
        limit("avail-v:" + str(u["id"]), 60)
        cfg = get(c, settings, 1)["data"]
        target_day = day or now().date()
        selected_course, duration_min = _resolve_course_and_duration(c, u, course_id, kind)
        start, end = _parse_window(target_day, start_time, duration_min, cfg)
        all_courses = rows(c, courses)
        all_vehicles = rows(c, fleet)
        win_start = datetime.combine(target_day - timedelta(days=1), time(0, 0))
        win_end = datetime.combine(target_day + timedelta(days=5), time(0, 0))
        busy_rows = rows(
            c,
            slots,
            slots.c.status.in_(live),
            slots.c.end >= win_start,
            slots.c.start < win_end,
        )
        outage_rows = rows(c, leave, leave.c.end >= win_start, leave.c.start < win_end)
        in_hours = (
            start >= now()
            and start >= datetime.combine(target_day, time(cfg["open"], 0))
            and end <= datetime.combine(target_day, time(cfg["close"], 0))
        )

        items = []
        for v in all_vehicles:
            if category and v["kind"].lower() != category.strip().lower():
                continue
            if kind == "Simulator" and v["kind"] != "Simulator":
                continue
            if kind == "Practical" and selected_course and not category and v["kind"] != selected_course["kind"]:
                continue
            if pickup and v["kind"] != "Car":
                continue
            status = _resource_status_at(
                "vehicle", v["id"], start, end, busy_rows, outage_rows, v["status"]
            )
            if status == "Available" and start_time and not in_hours:
                status = "Unavailable"
            suitable = [cr["name"] for cr in all_courses if cr["kind"] == v["kind"]]
            next_slot = (
                start.isoformat(timespec="minutes")
                if status == "Available" and in_hours
                else _next_vehicle_slot(v, target_day, duration_min, cfg, busy_rows, outage_rows)
            )
            items.append(
                _safe_vehicle(v)
                | {
                    "status": status,
                    "available": status == "Available" and (not start_time or in_hours),
                    "next_available_slot": next_slot,
                    "suitable_courses": suitable,
                    "lesson_duration_minutes": duration_min,
                }
            )
        return {
            "date": str(target_day),
            "start_time": start.strftime("%H:%M"),
            "end_time": end.strftime("%H:%M"),
            "duration_minutes": duration_min,
            "operating_hours": f"{cfg['open']:02d}:00 – {cfg['close']:02d}:00",
            "course": selected_course["name"] if selected_course else None,
            "vehicles": items,
        }


@router.get("/availability/instructors")
def available_instructors(
    r: Request,
    day: date | None = None,
    start_time: str | None = None,
    course_id: int | None = None,
    category: str | None = None,
    female: bool = False,
    kind: str = "Practical",
):
    with engine.connect() as c:
        u = current(c, r)
        limit("avail-i:" + str(u["id"]), 60)
        cfg = get(c, settings, 1)["data"]
        target_day = day or now().date()
        selected_course, duration_min = _resolve_course_and_duration(c, u, course_id, kind)
        start, end = _parse_window(target_day, start_time, duration_min, cfg)
        req_category = (category or (selected_course["kind"] if selected_course else "")).strip()
        staff = rows(c, users, users.c.role == "Instructor", users.c.active)
        win_start = datetime.combine(target_day - timedelta(days=1), time(0, 0))
        win_end = datetime.combine(target_day + timedelta(days=5), time(0, 0))
        busy_rows = rows(
            c,
            slots,
            slots.c.status.in_(live),
            slots.c.end >= win_start,
            slots.c.start < win_end,
        )
        outage_rows = rows(c, leave, leave.c.end >= win_start, leave.c.start < win_end)
        in_hours = (
            start >= now()
            and start >= datetime.combine(target_day, time(cfg["open"], 0))
            and end <= datetime.combine(target_day, time(cfg["close"], 0))
        )

        items = []
        for t in staff:
            safe = _safe_instructor(t)
            if female and not safe["female"]:
                continue
            lower_skills = [sk.lower() for sk in safe["skills"]]
            if req_category and kind != "Theory" and req_category.lower() not in lower_skills:
                continue
            status = _resource_status_at("teacher", t["id"], start, end, busy_rows, outage_rows)
            within_shift = (
                start >= datetime.combine(target_day, time(safe["shift_from"], 0))
                and end <= datetime.combine(target_day, time(safe["shift_to"], 0))
            )
            if status == "Available" and start_time and (not within_shift or not in_hours):
                status = "Outside shift" if not within_shift else "Unavailable"
            day_slots = _instructor_slots_on_day(
                t, target_day, duration_min, cfg, busy_rows, outage_rows
            )
            next_slot = (
                f"{target_day}T{day_slots[0]}"
                if day_slots
                else None
            )
            if not next_slot:
                for offset in range(1, 4):
                    nd = target_day + timedelta(days=offset)
                    ns = _instructor_slots_on_day(t, nd, duration_min, cfg, busy_rows, outage_rows)
                    if ns:
                        next_slot = f"{nd}T{ns[0]}"
                        break
            items.append(
                safe
                | {
                    "status": status,
                    "available": status == "Available" and (not start_time or (within_shift and in_hours)),
                    "available_slots": day_slots,
                    "next_available_slot": next_slot,
                    "lesson_duration_minutes": duration_min,
                }
            )
        return {
            "date": str(target_day),
            "start_time": start.strftime("%H:%M"),
            "end_time": end.strftime("%H:%M"),
            "duration_minutes": duration_min,
            "operating_hours": f"{cfg['open']:02d}:00 – {cfg['close']:02d}:00",
            "course": selected_course["name"] if selected_course else None,
            "instructors": items,
        }


@router.get("/availability/slots")
def available_slots(
    r: Request,
    day: date,
    student_id: int | None = None,
    course_id: int | None = None,
    teacher_id: int | None = None,
    vehicle_id: int | None = None,
    female: bool = False,
    kind: str = "Practical",
):
    with engine.connect() as c:
        u = current(c, r)
        limit("avail-slots:" + str(u["id"]), 60)
        cfg = get(c, settings, 1)["data"]
        target_student = student_id if u["role"] in ("Owner", "Office") and student_id else u["id"]
        check(day >= now().date(), "Choose today or a future date", 422)
        if u["role"] == "Student" and kind != "Trial":
            if balance(c, u["id"], kind) <= 0:
                return {
                    "date": str(day),
                    "slots": [],
                    "reason": f"No remaining {kind} lesson credits. Purchase an extra lesson (INR {cfg['extra']}) or contact the office.",
                    "extra_lesson_price": cfg["extra"],
                }
        selected_course, duration_min = _resolve_course_and_duration(
            c,
            u if u["role"] == "Student" else get(c, users, target_student),
            course_id,
            kind,
        )
        plan = Planner(c)
        if not plan.staff:
            return {"date": str(day), "slots": [], "reason": "No instructors configured yet."}
        q = {
            "student": target_student,
            "kind": kind,
            "course": selected_course["id"] if selected_course else None,
            "female": female,
            "teacher": teacher_id,
            "strict": bool(teacher_id),
            "vehicle": vehicle_id,
            "pickup": "",
        }
        cursor = datetime.combine(day, time(cfg["open"], 0))
        limit_end = datetime.combine(day, time(cfg["close"], 0))
        results = []
        last_reason = "No matching slots available. Try another date or adjust filters."
        while cursor + timedelta(minutes=duration_min) <= limit_end:
            opts, why = plan.choices(q, cursor)
            if opts:
                free_teachers = sorted({t for _, t, _, _ in opts})
                free_vehicles = sorted({v for _, _, v, _ in opts if v is not None})
                results.append(
                    {
                        "time": cursor.strftime("%H:%M"),
                        "start": cursor.isoformat(timespec="minutes"),
                        "end": (cursor + timedelta(minutes=duration_min)).isoformat(
                            timespec="minutes"
                        ),
                        "duration_minutes": duration_min,
                        "available_instructor_ids": free_teachers,
                        "available_vehicle_ids": free_vehicles,
                    }
                )
            elif why:
                last_reason = why
            cursor += timedelta(minutes=30)
        return {
            "date": str(day),
            "duration_minutes": duration_min,
            "course": selected_course["name"] if selected_course else None,
            "slots": results,
            "reason": "" if results else last_reason,
            "late_cancel_minutes": cfg["late"],
            "extra_lesson_price": cfg["extra"],
        }


class BookLessonRequest(BaseModel):
    student: int | None = None
    start: str
    kind: str = "Practical"
    teacher: int | None = None
    vehicle: int | None = None
    strict: bool = False
    female: bool = False
    pickup: str = Field(default="", max_length=250)
    course: int | None = None


class RescheduleRequest(BaseModel):
    start: str
    teacher: int | None = None
    vehicle: int | None = None
    strict: bool = False
    female: bool = False
    pickup: str = Field(default="", max_length=250)


class CancelLessonRequest(BaseModel):
    reason: str = Field(default="Cancelled by user", max_length=300)
    school_initiated: bool = False


class ReassignRequest(BaseModel):
    teacher: int | None = None
    vehicle: int | None = None
    reason: str = Field(default="Resource reassigned by admin", max_length=300)


class ReviewRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=1000)


@router.post("/lessons/book")
def book_lesson_api(r: Request, p: BookLessonRequest):
    with engine.begin() as c:
        cfg = lock(c)
        u = current(c, r)
        staff = u["role"] in ("Owner", "Office")
        check(staff or u["role"] == "Student")
        sid = p.student if staff and p.student else u["id"]
        check(get(c, users, sid)["role"] == "Student", "Select a learner", 422)
        if p.kind in ("Trial", "RTO"):
            check(staff)
        q = {
            "student": sid,
            "start": p.start,
            "kind": p.kind,
            "teacher": p.teacher,
            "vehicle": p.vehicle,
            "strict": bool(p.strict or p.teacher),
            "female": bool(p.female),
            "pickup": p.pickup,
        }
        if p.course:
            q["course"] = p.course
        bid = Planner(c).book(q)
        b = get(c, slots, bid)
        log(c, u["id"], "booking.created", bid)
        return {
            "id": bid,
            "booking": b,
            "late_cancel_minutes": cfg["late"],
            "message": "Lesson booked successfully.",
        }


@router.get("/lessons/my-lessons")
def my_lessons(r: Request):
    with engine.connect() as c:
        u = current(c, r)
        cfg = get(c, settings, 1)["data"]
        if u["role"] == "Student":
            items = rows(c, slots, slots.c.student == u["id"])
        elif u["role"] == "Parent":
            child_ids = [lnk["student"] for lnk in rows(c, links, links.c.parent == u["id"])]
            items = rows(c, slots, slots.c.student.in_(child_ids)) if child_ids else []
        elif u["role"] == "Instructor":
            items = rows(c, slots, slots.c.teacher == u["id"])
        else:
            items = rows(c, slots)
        people_map = {x["id"]: x["name"] for x in rows(c, users)}
        vehicle_map = {x["id"]: x["name"] for x in rows(c, fleet)}
        out = []
        for b in sorted(items, key=lambda x: x["start"], reverse=True):
            is_late = late(b["start"], now(), cfg["late"]) if b["status"] in live else False
            out.append(
                b
                | {
                    "student_name": people_map.get(b["student"], ""),
                    "instructor_name": people_map.get(b["teacher"], ""),
                    "vehicle_name": vehicle_map.get(b["vehicle"], "Classroom"),
                    "cancellation_consumes_credit": is_late,
                }
            )
        return {"lessons": out, "late_cancel_minutes": cfg["late"]}


@router.patch("/lessons/{lesson_id}/reschedule")
def reschedule_lesson_api(r: Request, lesson_id: int, p: RescheduleRequest):
    with engine.begin() as c:
        lock(c)
        u = current(c, r)
        staff = u["role"] in ("Owner", "Office")
        b = get(c, slots, lesson_id)
        check(staff or (u["role"] == "Student" and b["student"] == u["id"]))
        check(b["status"] in live[:2] and (staff or b["start"] > now()), "Cannot reschedule", 409)
        q = {
            "student": b["student"],
            "start": p.start,
            "kind": b["kind"],
            "teacher": p.teacher,
            "vehicle": p.vehicle,
            "strict": bool(p.strict or p.teacher),
            "female": bool(p.female),
            "pickup": p.pickup or b["details"].get("pickup", ""),
        }
        if b["kind"] == "Trial" and b["details"].get("course"):
            q["course"] = b["details"]["course"]
        bid = Planner(c).book(q, lesson_id)
        log(c, u["id"], "booking.updated", bid, previous=str(b["start"]))
        return {"id": bid, "booking": get(c, slots, bid), "message": "Lesson rescheduled."}


@router.patch("/lessons/{lesson_id}/cancel")
def cancel_lesson_api(r: Request, lesson_id: int, p: CancelLessonRequest):
    with engine.begin() as c:
        cfg = lock(c)
        u = current(c, r)
        staff = u["role"] in ("Owner", "Office")
        b = get(c, slots, lesson_id)
        check(staff or (u["role"] == "Student" and b["student"] == u["id"] and b["start"] > now()))
        target_status = "School Cancelled" if (staff and p.school_initiated) else "Cancelled"
        final = transition(c, b, target_status, {"reason": p.reason}, cfg)
        log(c, u["id"], "booking.cancelled", lesson_id, status=final)
        return {
            "id": lesson_id,
            "status": final,
            "credit_consumed": final == "Late Cancelled",
            "message": (
                "Late cancellation (<3h): 1 lesson credit counted."
                if final == "Late Cancelled"
                else "Lesson cancelled and credit restored."
            ),
        }


@router.get("/admin/lessons")
def admin_lessons(
    r: Request,
    student_id: int | None = None,
    teacher_id: int | None = None,
    vehicle_id: int | None = None,
    status: str | None = None,
    day: date | None = None,
):
    with engine.connect() as c:
        u = current(c, r)
        check(u["role"] in ("Owner", "Office"))
        items = rows(c, slots)
        if student_id:
            items = [b for b in items if b["student"] == student_id]
        if teacher_id:
            items = [b for b in items if b["teacher"] == teacher_id]
        if vehicle_id:
            items = [b for b in items if b["vehicle"] == vehicle_id]
        if status:
            items = [b for b in items if b["status"] == status]
        if day:
            items = [b for b in items if b["start"].date() == day]
        people_map = {x["id"]: x["name"] for x in rows(c, users)}
        vehicle_map = {x["id"]: x["name"] for x in rows(c, fleet)}
        out = [
            b
            | {
                "student_name": people_map.get(b["student"], ""),
                "instructor_name": people_map.get(b["teacher"], ""),
                "vehicle_name": vehicle_map.get(b["vehicle"], "Classroom"),
            }
            for b in sorted(items, key=lambda x: x["start"], reverse=True)
        ]
        return {"lessons": out, "total": len(out)}


@router.post("/admin/lessons")
def admin_create_lesson(r: Request, p: BookLessonRequest):
    return book_lesson_api(r, p)


@router.patch("/admin/lessons/{lesson_id}/reassign")
def admin_reassign_lesson(r: Request, lesson_id: int, p: ReassignRequest):
    with engine.begin() as c:
        lock(c)
        u = current(c, r)
        check(u["role"] in ("Owner", "Office"))
        b = get(c, slots, lesson_id)
        check(b["status"] in live[:2], "Can only reassign scheduled/confirmed lessons", 409)
        new_teacher = p.teacher or b["teacher"]
        new_vehicle = p.vehicle if b["kind"] != "Theory" else None
        if b["kind"] != "Theory" and not new_vehicle:
            new_vehicle = b["vehicle"]

        t_user = get(c, users, new_teacher)
        check(t_user["role"] == "Instructor" and t_user["active"], "Select an active instructor", 422)
        if b["kind"] != "Theory":
            v_row = get(c, fleet, new_vehicle)
            check(v_row["status"] == "Available", "Selected vehicle is not available", 409)
            selected_course = course(c, b["student"]) if b["kind"] != "Trial" else get(c, courses, b["details"]["course"])
            expected_kind = "Simulator" if b["kind"] == "Simulator" else selected_course["kind"]
            check(v_row["kind"] == expected_kind, f"Vehicle must be a {expected_kind}", 409)
            check(
                expected_kind.lower() in [sk.lower() for sk in (t_user["profile"] or {}).get("skills", [])],
                f"Instructor is not qualified for {expected_kind}",
                409,
            )

        # Conflict check excluding the booking itself
        conflicts = rows(
            c,
            slots,
            slots.c.id != lesson_id,
            slots.c.status.in_(live),
            slots.c.start < b["end"],
            slots.c.end > b["start"],
        )
        check(
            not any(x["teacher"] == new_teacher for x in conflicts),
            "Selected instructor already has an overlapping booking",
            409,
        )
        if new_vehicle:
            check(
                not any(x["vehicle"] == new_vehicle for x in conflicts),
                "Selected vehicle already has an overlapping booking",
                409,
            )
        outages = rows(c, leave, leave.c.start < b["end"], leave.c.end > b["start"])
        check(
            not any(o["teacher"] == new_teacher for o in outages),
            "Selected instructor is on leave during this time",
            409,
        )
        if new_vehicle:
            check(
                not any(o["vehicle"] == new_vehicle for o in outages),
                "Selected vehicle has an outage/maintenance during this time",
                409,
            )

        old_teacher = b["teacher"]
        details = dict(b["details"] or {})
        details.pop("needsReview", None)
        details["reassignedReason"] = p.reason
        change(c, slots, lesson_id, teacher=new_teacher, vehicle=new_vehicle, details=details)
        notify(c, b["student"], f"Booking #{lesson_id} updated · instructor/vehicle reassigned")
        notify(c, new_teacher, f"Booking #{lesson_id} assigned to you · {b['start']:%d %b %H:%M}")
        if old_teacher != new_teacher:
            notify(c, old_teacher, f"Booking #{lesson_id} moved to another instructor")
        log(c, u["id"], "booking.reassigned", lesson_id, teacher=new_teacher, vehicle=new_vehicle)
        return {"id": lesson_id, "booking": get(c, slots, lesson_id)}


@router.post("/lessons/review")
def submit_review(r: Request, p: ReviewRequest):
    with engine.begin() as c:
        u = current(c, r)
        check(u["role"] == "Student")
        licence_row = one(c, lic, lic.c.student == u["id"])
        check(
            licence_row and licence_row["status"] in ("Driving Test Passed", "Licence Completed"),
            "Course reviews can be submitted after passing your driving test",
            409,
        )
        details = dict(licence_row["details"] or {})
        details["review"] = {
            "rating": p.rating,
            "comment": p.comment.strip(),
            "submitted_at": now().isoformat(timespec="minutes"),
        }
        change(c, lic, licence_row["id"], details=details)
        log(c, u["id"], "course.review", u["id"], rating=p.rating)
        return {"ok": True, "review": details["review"]}


# Keep demo export check harmlessly referenced
_ = (HTTPException, demo)
