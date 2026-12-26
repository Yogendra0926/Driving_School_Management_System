"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bike,
  CarFront,
  CalendarClock,
  Clock,
  Monitor,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";
import {
  fetchAvailableInstructors,
  fetchAvailableVehicles,
} from "@/services/schoolService";
import { today, when } from "@/utils/format";
import { show } from "@/utils/modalHelpers";
import { Button, Btn } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { BookingWizardModal } from "@/components/dashboard/BookingWizardModal";

function statusTone(status = "") {
  const low = status.toLowerCase();
  if (low === "available") return "green";
  if (low.includes("maintenance") || low.includes("breakdown") || low.includes("leave")) {
    return "amber";
  }
  return "";
}

export function AvailableResourcesPanel({ d }) {
  const enrollment = (d.enrollments || []).find(
    (e) => e.student === d.me.id && e.active,
  );
  const [day, setDay] = useState(today(1));
  const [startTime, setStartTime] = useState("08:00");
  const [courseId, setCourseId] = useState(enrollment?.course || "");
  const [category, setCategory] = useState("");
  const [female, setFemale] = useState(Boolean(d.me.profile?.female));
  const [pickup, setPickup] = useState(false);

  const vehiclesQuery = useQuery({
    queryKey: ["avail-vehicles", day, startTime, courseId, category, pickup],
    queryFn: () =>
      fetchAvailableVehicles({
        day,
        start_time: startTime || undefined,
        course_id: courseId || undefined,
        category: category || undefined,
        pickup,
      }),
  });

  const instructorsQuery = useQuery({
    queryKey: ["avail-instructors", day, startTime, courseId, category, female],
    queryFn: () =>
      fetchAvailableInstructors({
        day,
        start_time: startTime || undefined,
        course_id: courseId || undefined,
        category: category || undefined,
        female,
      }),
  });

  const vehicles = vehiclesQuery.data?.vehicles || [];
  const instructors = instructorsQuery.data?.instructors || [];
  const isFetching = vehiclesQuery.isFetching || instructorsQuery.isFetching;

  const openBook = (opts = {}) => {
    show(
      "Schedule Lesson",
      <BookingWizardModal
        d={d}
        initialStart={`${day}T${opts.time || startTime || "08:00"}`}
        initialTeacher={opts.teacher || null}
        initialVehicle={opts.vehicle || null}
        initialFemale={female}
      />,
    );
  };

  function refreshAll() {
    vehiclesQuery.refetch();
    instructorsQuery.refetch();
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-4">
        <div className="between">
          <div>
            <h2 className="m-0 text-lg">Live Availability Filters</h2>
            <small>
              Operating hours:{" "}
              {vehiclesQuery.data?.operating_hours ||
                `${d.settings?.open || 6}:00 – ${d.settings?.close || 20}:00`}{" "}
              IST · Real-time database calculation
            </small>
          </div>
          <Btn onClick={refreshAll} disabled={isFetching}>
            <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
            Refresh
          </Btn>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label>
            <span>Date</span>
            <input
              type="date"
              min={today()}
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </label>
          <label>
            <span>Start time (IST)</span>
            <input
              type="time"
              min="06:00"
              max="19:30"
              step="1800"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </label>
          <label>
            <span>Course</span>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">All / My Course</option>
              {(d.courses || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.minutes}m)
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Vehicle category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Any category</option>
              <option value="Car">Car (Dual-Control)</option>
              <option value="Scooter">Scooter</option>
              <option value="Simulator">Simulator</option>
            </select>
          </label>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="row text-xs">
              <input
                type="checkbox"
                checked={female}
                onChange={(e) => setFemale(e.target.checked)}
              />
              <span>Woman instructor</span>
            </label>
            <label className="row text-xs">
              <input
                type="checkbox"
                checked={pickup}
                onChange={(e) => setPickup(e.target.checked)}
              />
              <span>Home pickup</span>
            </label>
          </div>
        </div>
      </section>

      {/* Instructors */}
      <section className="space-y-3">
        <div className="between">
          <h3 className="m-0">
            Instructors ({instructors.filter((i) => i.available).length} available of{" "}
            {instructors.length})
          </h3>
          {instructorsQuery.data?.duration_minutes && (
            <small>
              Lesson duration: {instructorsQuery.data.duration_minutes} minutes
            </small>
          )}
        </div>

        {instructorsQuery.isLoading ? (
          <div className="panel">Checking instructor availability…</div>
        ) : instructorsQuery.isError ? (
          <div className="panel" role="alert">
            Could not load instructor availability. Please retry.
          </div>
        ) : !instructors.length ? (
          <div className="panel">
            No instructors match the selected filters. Try clearing the woman
            instructor preference or switching category.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {instructors.map((inst) => {
              const initials = inst.name
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <article
                  key={inst.id}
                  className="panel flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="between items-start">
                      <div className="flex items-center gap-3">
                        <span className="avatar">{initials}</span>
                        <div>
                          <h4 className="m-0 text-base font-bold">{inst.name}</h4>
                          <small>{inst.experience}</small>
                        </div>
                      </div>
                      <Badge className={statusTone(inst.status)}>
                        {inst.status}
                      </Badge>
                    </div>

                    <div className="space-y-1.5 text-xs text-[var(--muted)]">
                      <div className="flex items-center gap-2">
                        <Clock size={14} />
                        <span>Shift: {inst.shift} IST</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <UserCheck size={14} />
                        <span>Categories: {inst.skills?.join(", ") || "—"}</span>
                      </div>
                      {inst.female && (
                        <div className="flex items-center gap-2 text-[var(--blue)] font-semibold">
                          <ShieldCheck size={14} />
                          <span>Woman instructor available</span>
                        </div>
                      )}
                      {inst.next_available_slot && (
                        <div className="flex items-center gap-2">
                          <CalendarClock size={14} />
                          <span>Next free: {when(inst.next_available_slot)}</span>
                        </div>
                      )}
                    </div>

                    {inst.available_slots?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {inst.available_slots.slice(0, 6).map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => openBook({ teacher: inst.id, time: slot })}
                            className="rounded-md border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold hover:bg-[var(--soft)] hover:text-[var(--blue)]"
                          >
                            {slot}
                          </button>
                        ))}
                        {inst.available_slots.length > 6 && (
                          <small className="self-center">
                            +{inst.available_slots.length - 6} more
                          </small>
                        )}
                      </div>
                    )}
                  </div>

                  <Button
                    disabled={!inst.available && !inst.available_slots?.length}
                    onClick={() =>
                      openBook({
                        teacher: inst.id,
                        time: inst.available
                          ? startTime
                          : inst.available_slots?.[0] || startTime,
                      })
                    }
                    className="w-full"
                  >
                    Book Lesson
                  </Button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Vehicles */}
      <section className="space-y-3">
        <h3 className="m-0">
          Vehicles ({vehicles.filter((v) => v.available).length} available of{" "}
          {vehicles.length})
        </h3>

        {vehiclesQuery.isLoading ? (
          <div className="panel">Checking vehicle availability…</div>
        ) : vehiclesQuery.isError ? (
          <div className="panel" role="alert">
            Could not load vehicle availability. Please retry.
          </div>
        ) : !vehicles.length ? (
          <div className="panel">
            No vehicles match the selected filters. Try selecting another category
            or disabling home pickup.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {vehicles.map((v) => {
              const Icon =
                v.kind === "Scooter"
                  ? Bike
                  : v.kind === "Simulator"
                    ? Monitor
                    : CarFront;
              return (
                <article
                  key={v.id}
                  className="panel flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="between items-start">
                      <div className="flex items-center gap-3">
                        <span className="courseIcon">
                          <Icon size={20} />
                        </span>
                        <div>
                          <h4 className="m-0 text-base font-bold">{v.name}</h4>
                          <small>{v.registration}</small>
                        </div>
                      </div>
                      <Badge className={statusTone(v.status)}>{v.status}</Badge>
                    </div>

                    <div className="space-y-1.5 text-xs text-[var(--muted)]">
                      <div>
                        <strong>{v.kind}</strong> · {v.transmission}
                        {v.dual_control ? " · Dual-control" : ""}
                      </div>
                      <div>{v.model}</div>
                      <div>
                        Courses: {v.suitable_courses?.join(", ") || "All"}
                      </div>
                      {v.next_available_slot && (
                        <div className="flex items-center gap-2">
                          <CalendarClock size={14} />
                          <span>Next free: {when(v.next_available_slot)}</span>
                        </div>
                      )}
                      {["Under maintenance", "Breakdown"].includes(v.status) && (
                        <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-semibold">
                          <Wrench size={13} />
                          <span>Temporarily unavailable for booking</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <Button
                    disabled={!v.available}
                    onClick={() => openBook({ vehicle: v.id, time: startTime })}
                    className="w-full"
                  >
                    {v.available ? "Book Lesson" : v.status}
                  </Button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
