"use client";

import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  ShieldAlert,
} from "lucide-react";
import {
  bookLessonApi,
  fetchAvailableInstructors,
  fetchAvailableSlots,
  fetchAvailableVehicles,
  rescheduleLessonApi,
} from "@/services/schoolService";
import { errorText } from "@/services/api";
import { today, byId } from "@/utils/format";
import { close, toast } from "@/utils/modalHelpers";
import { Button, Btn } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function BookingWizardModal({
  d,
  initialStudent = null,
  initialStart = null,
  initialTeacher = null,
  initialVehicle = null,
  initialFemale = false,
  existingBooking = null,
  onSuccess,
}) {
  const staff = ["Owner", "Office"].includes(d.me.role);
  const enrolledStudents = useMemo(
    () =>
      (d.people || []).filter(
        (p) =>
          p.role === "Student" &&
          (d.enrollments || []).some((e) => e.student === p.id && e.active),
      ),
    [d.people, d.enrollments],
  );

  const defaultStudent =
    existingBooking?.student ||
    (initialStudent && enrolledStudents.some((s) => s.id === initialStudent)
      ? initialStudent
      : staff
        ? enrolledStudents[0]?.id || ""
        : d.me.id);

  const parsedDate =
    initialStart?.slice(0, 10) ||
    existingBooking?.start?.slice(0, 10) ||
    today(1);
  const parsedTime =
    initialStart?.length >= 16
      ? initialStart.slice(11, 16)
      : existingBooking?.start?.length >= 16
        ? existingBooking.start.slice(11, 16)
        : "";

  const [studentId, setStudentId] = useState(defaultStudent);
  const [kind, setKind] = useState(existingBooking?.kind || "Practical");
  const [day, setDay] = useState(parsedDate);
  const [selectedTime, setSelectedTime] = useState(parsedTime);
  const [female, setFemale] = useState(Boolean(initialFemale));
  const [teacherId, setTeacherId] = useState(
    initialTeacher || existingBooking?.teacher || "",
  );
  const [vehicleId, setVehicleId] = useState(
    initialVehicle || existingBooking?.vehicle || "",
  );
  const [pickup, setPickup] = useState(
    existingBooking?.details?.pickup ||
      byId(d.people, defaultStudent)?.profile?.pickup ||
      "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);
  const [step, setStep] = useState(1);

  const enrollment = (d.enrollments || []).find(
    (e) => e.student === Number(studentId) && e.active,
  );
  const activeCourse = byId(d.courses, enrollment?.course);
  const remainingCredits = (d.ledger || [])
    .filter(
      (x) =>
        x.student === Number(studentId) &&
        x.kind === (kind === "Trial" || kind === "RTO" ? "Practical" : kind),
    )
    .reduce((sum, x) => sum + x.available, 0);

  const slotsQuery = useQuery({
    queryKey: [
      "wizard-slots",
      day,
      studentId,
      activeCourse?.id,
      kind,
      female,
    ],
    enabled: Boolean(day && studentId),
    queryFn: () =>
      fetchAvailableSlots({
        day,
        student_id: staff ? Number(studentId) : undefined,
        course_id: activeCourse?.id,
        kind,
        female,
      }),
  });

  const vehiclesQuery = useQuery({
    queryKey: [
      "wizard-vehicles",
      day,
      selectedTime,
      activeCourse?.id,
      kind,
    ],
    enabled: Boolean(day && selectedTime && kind !== "Theory"),
    queryFn: () =>
      fetchAvailableVehicles({
        day,
        start_time: selectedTime,
        course_id: activeCourse?.id,
        kind,
      }),
  });

  const instructorsQuery = useQuery({
    queryKey: [
      "wizard-instructors",
      day,
      selectedTime,
      activeCourse?.id,
      kind,
      female,
    ],
    enabled: Boolean(day && selectedTime),
    queryFn: () =>
      fetchAvailableInstructors({
        day,
        start_time: selectedTime,
        course_id: activeCourse?.id,
        kind,
        female,
      }),
  });

  const availableSlots = slotsQuery.data?.slots || [];
  const freeInstructors = (instructorsQuery.data?.instructors || []).filter(
    (t) => t.available,
  );
  const freeVehicles = (vehiclesQuery.data?.vehicles || []).filter(
    (v) => v.available,
  );

  // Auto-clear selected time if no longer valid after changing filters
  useEffect(() => {
    if (!selectedTime || !slotsQuery.data?.slots) return;
    if (
      !existingBooking &&
      slotsQuery.data.slots.length > 0 &&
      !slotsQuery.data.slots.some((s) => s.time === selectedTime)
    ) {
      setSelectedTime(slotsQuery.data.slots[0].time);
    }
  }, [slotsQuery.data, selectedTime, existingBooking]);

  async function handleConfirm(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!studentId) {
      setError("Please select an enrolled learner.");
      return;
    }
    if (!selectedTime) {
      setError("Please select an available time slot.");
      return;
    }
    setBusy(true);
    try {
      const startIso = `${day}T${selectedTime}`;
      const payload = {
        student: staff ? Number(studentId) : undefined,
        start: startIso,
        kind,
        teacher: teacherId ? Number(teacherId) : null,
        vehicle: kind === "Theory" ? null : vehicleId ? Number(vehicleId) : null,
        strict: Boolean(teacherId),
        female,
        pickup: pickup.trim(),
      };
      const res = existingBooking
        ? await rescheduleLessonApi(existingBooking.id, payload)
        : await bookLessonApi(payload);
      setConfirmed(res);
      toast(existingBooking ? "Lesson rescheduled" : "Lesson booked successfully");
      onSuccess?.(res);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  if (confirmed) {
    const b = confirmed.booking;
    return (
      <div className="space-y-4 text-center py-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 size={26} />
        </div>
        <h3 className="m-0">
          {existingBooking ? "Lesson Rescheduled!" : "Lesson Confirmed!"}
        </h3>
        <div className="summary text-left space-y-1.5 text-xs">
          <div className="between">
            <span>Booking ID</span>
            <strong>#{b?.id}</strong>
          </div>
          <div className="between">
            <span>Start (IST)</span>
            <strong>{b?.start?.replace("T", " ").slice(0, 16)}</strong>
          </div>
          <div className="between">
            <span>End (IST)</span>
            <strong>{b?.end?.replace("T", " ").slice(0, 16)}</strong>
          </div>
          <div className="between">
            <span>Instructor</span>
            <strong>{byId(d.people, b?.teacher)?.name || "Assigned"}</strong>
          </div>
          {b?.vehicle && (
            <div className="between">
              <span>Vehicle</span>
              <strong>{byId(d.vehicles, b?.vehicle)?.name || `#${b.vehicle}`}</strong>
            </div>
          )}
        </div>
        <Button onClick={close} className="w-full">
          Done
        </Button>
      </div>
    );
  }

  const duration =
    slotsQuery.data?.duration_minutes ||
    ({ Theory: 60, Simulator: 30, RTO: 60, Trial: 30 }[kind] ||
      activeCourse?.minutes ||
      45);

  return (
    <form className="form" onSubmit={handleConfirm}>
      {/* 3-Step Indicator */}
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-1.5 text-xs">
        {[
          [1, "1. Date & Time"],
          [2, "2. Resources"],
          [3, "3. Review"],
        ].map(([num, label]) => {
          const active = step === num;
          const completed = step > num;
          return (
            <button
              key={num}
              type="button"
              disabled={num === 2 && !selectedTime || num === 3 && !selectedTime}
              onClick={() => setStep(num)}
              className={`rounded-lg px-2 py-1.5 text-center font-semibold transition-colors ${
                active
                  ? "bg-[var(--blue)] text-white"
                  : completed
                    ? "bg-[var(--soft)] text-[var(--blue)]"
                    : "text-[var(--muted)]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          {staff && !existingBooking && (
            <label>
              <span>Enrolled learner</span>
              <select
                value={studentId}
                onChange={(e) => {
                  const sid = e.target.value;
                  setStudentId(sid);
                  setTeacherId("");
                  setVehicleId("");
                  setPickup(byId(d.people, Number(sid))?.profile?.pickup || "");
                }}
                required
              >
                {enrolledStudents.length === 0 && (
                  <option value="">No enrolled learners yet</option>
                )}
                {enrolledStudents.map((s) => {
                  const cr = (d.enrollments || []).find((e) => e.student === s.id);
                  const cn = byId(d.courses, cr?.course)?.name || "";
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} (#{s.id}) · {cn}
                    </option>
                  );
                })}
              </select>
            </label>
          )}

          {!staff && !activeCourse && (
            <div role="alert">
              You need an active course enrollment before booking lessons.
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {!existingBooking && (
              <label>
                <span>Lesson type</span>
                <select
                  value={kind}
                  onChange={(e) => {
                    setKind(e.target.value);
                    setVehicleId("");
                    setTeacherId("");
                  }}
                >
                  <option value="Practical">Practical ({activeCourse?.minutes || 45} min)</option>
                  <option value="Theory">Theory (60 min)</option>
                  <option value="Simulator">Simulator (30 min)</option>
                  {staff && <option value="RTO">RTO Driving Test (60 min)</option>}
                </select>
              </label>
            )}

            <label>
              <span>Lesson date</span>
              <input
                type="date"
                min={today()}
                value={day}
                onChange={(e) => {
                  setDay(e.target.value);
                  setSelectedTime("");
                  setTeacherId("");
                  setVehicleId("");
                }}
                required
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
              <Clock size={14} /> Duration: <strong>{duration} min</strong>
              {activeCourse ? ` · ${activeCourse.name}` : ""}
            </span>
            {kind !== "Trial" && kind !== "RTO" && (
              <Badge>{remainingCredits} {kind} credit(s) left</Badge>
            )}
          </div>

          <label className="row">
            <input
              type="checkbox"
              checked={female}
              onChange={(e) => {
                setFemale(e.target.checked);
                setTeacherId("");
              }}
            />
            <span>Prefer / require a woman instructor</span>
          </label>

          <div>
            <small className="mb-1.5 font-semibold text-[var(--ink)]">
              Available time slots (IST)
            </small>
            {slotsQuery.isLoading ? (
              <p className="m-0 text-xs">Checking real-time availability…</p>
            ) : !availableSlots.length ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                {slotsQuery.data?.reason || "No available slots for this date and preference."}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
                {availableSlots.map((slot) => {
                  const active = selectedTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => {
                        setSelectedTime(slot.time);
                        setTeacherId("");
                        setVehicleId("");
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[var(--blue)] bg-[var(--blue)] text-white"
                          : "border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--soft)]"
                      }`}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="row justify-end">
            <Btn onClick={close}>Cancel</Btn>
            <Button
              type="button"
              disabled={!selectedTime || !studentId}
              onClick={() => setStep(2)}
            >
              Next: Select Resources
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--muted)]">
            Showing available resources for <strong>{day}</strong> at{" "}
            <strong>{selectedTime} IST</strong> ({duration} min · {kind})
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label>
              <span>Available instructor</span>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
              >
                <option value="">
                  Auto-assign best available ({freeInstructors.length} free)
                </option>
                {freeInstructors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.shift})
                  </option>
                ))}
              </select>
            </label>
            {kind !== "Theory" && (
              <label>
                <span>Available vehicle</span>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                >
                  <option value="">
                    Auto-assign best compatible ({freeVehicles.length} free)
                  </option>
                  {freeVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.registration})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {kind === "Practical" && (
            <label>
              <span className="inline-flex items-center gap-1">
                <MapPin size={13} /> Home pickup address (optional)
              </span>
              <input
                type="text"
                maxLength={250}
                placeholder="Pickup location for your lesson"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
              />
            </label>
          )}

          <div className="row justify-between">
            <Btn onClick={() => setStep(1)}>Back</Btn>
            <Button type="button" onClick={() => setStep(3)}>
              Next: Review & Confirm
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="summary space-y-1.5 text-xs">
            <div className="between">
              <span>Learner</span>
              <strong>{byId(d.people, Number(studentId))?.name || `#${studentId}`}</strong>
            </div>
            <div className="between">
              <span>Lesson Type</span>
              <strong>{kind} ({duration} min)</strong>
            </div>
            <div className="between">
              <span>Date & Time (IST)</span>
              <strong>{day} · {selectedTime}</strong>
            </div>
            <div className="between">
              <span>Instructor</span>
              <strong>
                {teacherId
                  ? freeInstructors.find((t) => String(t.id) === String(teacherId))?.name || "Selected"
                  : "Auto-assign best available"}
              </strong>
            </div>
            {kind !== "Theory" && (
              <div className="between">
                <span>Vehicle</span>
                <strong>
                  {vehicleId
                    ? freeVehicles.find((v) => String(v.id) === String(vehicleId))?.name || "Selected"
                    : "Auto-assign best compatible"}
                </strong>
              </div>
            )}
            {pickup && (
              <div className="between">
                <span>Pickup</span>
                <strong>{pickup}</strong>
              </div>
            )}
            {kind !== "Trial" && kind !== "RTO" && (
              <div className="between">
                <span>Remaining Credits</span>
                <strong>{remainingCredits} {kind}</strong>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-xs text-[var(--muted)]">
            <div className="flex items-start gap-2">
              <Info size={14} className="shrink-0 mt-0.5 text-[var(--blue)]" />
              <span>
                <strong>Cancellation policy:</strong> Cancelling less than{" "}
                <strong>{(d.settings?.late || 180) / 60} hours</strong> before the
                scheduled time still counts against your lesson balance. Earlier
                cancellations restore your credit.
              </span>
            </div>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 text-xs">
              <ShieldAlert size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="row justify-between">
            <Btn onClick={() => setStep(2)} disabled={busy}>
              Back
            </Btn>
            <Button type="submit" disabled={busy || !selectedTime || !studentId}>
              {busy
                ? "Confirming…"
                : existingBooking
                  ? "Confirm Reschedule"
                  : "Confirm Booking"}
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
