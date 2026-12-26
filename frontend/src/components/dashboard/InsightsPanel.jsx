"use client";

import { useState, useEffect, useRef } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  BarChart,
  Bar,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  CalendarDays,
  Wallet,
  MessagesSquare,
  Sparkles,
  Download,
  ArrowRight,
} from "lucide-react";
import FullCalendar from "@fullcalendar/react";
import timeGrid from "@fullcalendar/timegrid";
import dayGrid from "@fullcalendar/daygrid";
import interaction from "@fullcalendar/interaction";
import SignatureCanvas from "react-signature-canvas";
import { run, errorText } from "@/services/api";
import {
  fetchMetrics,
  askAnalyst,
  fetchCoachReport,
  uploadDocument,
} from "@/services/schoolService";
import { today, when, inr } from "@/utils/format";
import { form, show, toast, close } from "@/utils/modalHelpers";
import { Btn, Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataGrid } from "@/components/ui/DataGrid";
import { Facts } from "@/components/ui/Facts";

export function Cards({ items = {} }) {
  return (
    <div className="quad">
      {Object.entries(items).map(([name, val], idx) => {
        const Icon = [Users, CalendarDays, Wallet, MessagesSquare][idx % 4];
        return (
          <div className="panel metric" key={name}>
            <span>
              <Icon />
            </span>
            <small>{name.replace(" INR", "")}</small>
            <b>{name.includes(" INR") ? inr(val) : val}</b>
          </div>
        );
      })}
    </div>
  );
}

function Chart({ points = {}, bar = false }) {
  const data = Object.entries(points).map(([name, y]) => ({
    name,
    y: Number(y),
  }));
  const ChartComp = bar ? BarChart : AreaChart;

  return (
    <div style={{ height: 245, minWidth: 0 }}>
      {!data.length ? (
        <p>No activity in period</p>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <ChartComp data={data}>
            <defs>
              <linearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#2764ff" stopOpacity=".3" />
                <stop offset="100%" stopColor="#2764ff" stopOpacity=".01" />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              minTickGap={18}
              fontSize={11}
            />
            <YAxis tickLine={false} axisLine={false} width={54} fontSize={11} />
            <Tooltip contentStyle={{ color: "#172449" }} />
            {bar ? (
              <Bar dataKey="y" fill="#3264f3" radius={[5, 5, 0, 0]} />
            ) : (
              <Area
                dataKey="y"
                type="monotone"
                fill="url(#wash)"
                stroke="#2860ed"
                strokeWidth={3}
              />
            )}
          </ChartComp>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function Insights({ full = false, side = null }) {
  const [start, setStart] = useState(today().slice(0, 8) + "01");
  const [end, setEnd] = useState(today());
  const [chart, setChart] = useState("Revenue");

  const range = `?start=${start}&end=${end}`;
  const { data: d, isError } = useQuery({
    queryKey: ["metrics", range],
    queryFn: () => fetchMetrics(range),
  });

  function preset(v) {
    setEnd(today());
    setStart(
      v === "week"
        ? today(-((new Date(today()).getUTCDay() + 6) % 7))
        : v === "month"
          ? today().slice(0, 8) + "01"
          : today(),
    );
  }

  return (
    <>
      <div className="row filters">
        <Btn onClick={() => preset("today")}>Today</Btn>
        <Btn onClick={() => preset("week")}>This week</Btn>
        <Btn onClick={() => preset("month")}>This month</Btn>
        <input
          aria-label="From date"
          type="date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
        <input
          aria-label="End date"
          type="date"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
        {full && (
          <>
            {["pdf", "csv"].map((fmt) => (
              <Btn key={fmt} asChild>
                <a href={`/api/metrics${range}&fmt=${fmt}`}>
                  <Download />
                  {fmt.toUpperCase()}
                </a>
              </Btn>
            ))}
            <Button
              onClick={() =>
                form(
                  "Business analyst",
                  async (p) => askAnalyst(range, p),
                  ["question:area:Ask in English or Hindi"],
                  {},
                  (r) =>
                    show(
                      r.source,
                      <div className="space-y-3">
                        <p className="m-0">{r.answer}</p>
                        <Facts data={r.support} />
                      </div>,
                    ),
                  "Ask",
                )
              }
            >
              <Sparkles />
              Ask analyst
            </Button>
          </>
        )}
      </div>

      {!d ? (
        <p>
          {isError ? "Unable to load. Check date range." : "Loading metrics…"}
        </p>
      ) : (
        <>
          <Cards
            items={
              full
                ? d.kpi
                : Object.fromEntries(
                    [
                      "Active learners",
                      "Classes today",
                      "Collected INR",
                      "Pending enquiries",
                    ].map((k) => [k, d.kpi?.[k]]),
                  )
            }
          />
          <div className={full ? "" : "split"}>
            <section className="panel">
              <div className="between">
                <h3>
                  {chart}{" "}
                  {[
                    "Revenue",
                    "Maintenance",
                    "Fuel",
                    "Collections",
                    "Courses",
                  ].includes(chart)
                    ? "· INR"
                    : ""}
                </h3>
                <select
                  aria-label="Chart"
                  value={chart}
                  onChange={(e) => setChart(e.target.value)}
                >
                  {Object.keys(d.charts || {}).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </div>
              <p>{d.period}</p>
              <Chart
                points={d.charts?.[chart] || {}}
                bar={
                  !["Revenue", "Admissions", "Maintenance", "Fuel"].includes(
                    chart,
                  )
                }
              />
            </section>
            {side}
          </div>
        </>
      )}
    </>
  );
}

export function Calendar({ bookings = [], who, open, book }) {
  const [initialView, setInitialView] = useState("timeGridWeek");

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 700) {
      setInitialView("timeGridDay");
    }
  }, []);

  return (
    <div className="panel calendar">
      <FullCalendar
        key={initialView}
        plugins={[dayGrid, timeGrid, interaction]}
        initialView={initialView}
        height="auto"
        slotMinTime="06:00:00"
        slotMaxTime="20:00:00"
        allDaySlot={false}
        headerToolbar={{
          left: "prev,next",
          center: "title",
          right: "timeGridDay,timeGridWeek,dayGridMonth",
        }}
        dateClick={(x) => book?.(undefined, x.dateStr.slice(0, 16))}
        eventClick={(x) => open(bookings.find((b) => b.id === +x.event.id))}
        events={bookings
          .filter((x) => !x.status.includes("Cancelled"))
          .map((x) => ({
            id: String(x.id),
            title: `${who(x.student)} · ${x.kind}`,
            start: x.start,
            end: x.end,
            color: x.status === "Completed" ? "#168776" : "#235cea",
          }))}
      />
    </div>
  );
}

export function Coach({ s }) {
  const [hi, setHi] = useState(false);
  const { data, isError } = useQuery({
    queryKey: ["coach", s, hi],
    queryFn: () => fetchCoachReport(s, hi),
    staleTime: 60000,
  });

  return (
    <div className="space-y-3">
      <Btn onClick={() => setHi(!hi)}>{hi ? "English" : "हिन्दी"}</Btn>
      {data ? (
        <>
          <h2>{data.score} / 100 · Advisory</h2>
          <Badge>{data.source}</Badge>
          <p>
            Practical {data.weights[0]}% + mock tests {data.weights[1]}% +
            completion {data.weights[2]}%. Missing evidence counts as zero.
            Instructor confirmation required. No official certification.
          </p>
          <Facts
            data={{
              ...data.report,
              safetyReview:
                data.safetyReview?.join(", ") || "No threshold flags",
              remaining: data.remaining,
            }}
          />
        </>
      ) : (
        <p>
          {isError ? "Enrol before requesting a report." : "Preparing report…"}
        </p>
      )}
    </div>
  );
}

export function Progress({ lessons = [], s }) {
  const list = lessons
    .filter((b) => b.student === s && b.details?.ratings)
    .sort((a, b) => a.start.localeCompare(b.start));

  if (!list.length) {
    return <div className="panel">No assessed lessons yet.</div>;
  }

  const pts = Object.entries(list.at(-1).details.ratings)
    .map(([name, v]) => ({ name, value: Number(v) }))
    .sort((a, b) => a.value - b.value);
  const scores = list.map((x) => {
    const v = Object.values(x.details.ratings).map(Number);
    return Math.round((v.reduce((a, b) => a + b, 0) * 20) / v.length);
  });

  return (
    <>
      <div className="split">
        <div className="panel">
          <h3>Latest skills · out of 5</h3>
          <div style={{ height: 295 }}>
            <ResponsiveContainer>
              <RadarChart data={pts} outerRadius="64%">
                <PolarGrid />
                <PolarAngleAxis dataKey="name" tick={{ fontSize: 10 }} />
                <Radar
                  dataKey="value"
                  fill="#2463eb"
                  stroke="#2463eb"
                  fillOpacity={0.28}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p>
            Focus · {pts[0]?.name} · Strongest · {pts.at(-1)?.name}
          </p>
        </div>
        <div className="panel">
          <h3>Skill average · %</h3>
          <Chart
            points={Object.fromEntries(scores.map((v, i) => [i + 1, v]))}
          />
          <small>Change · {scores.at(-1) - scores[0]} percentage points</small>
        </div>
      </div>
      <DataGrid
        rows={[...list].reverse()}
        cols={{
          Lesson: (x) => when(x.start),
          Feedback: (x) => x.details?.feedback,
          Next: (x) => x.details?.next,
        }}
        actions={(x) => (
          <Btn onClick={() => show("Assessment", <Facts data={x.details} />)}>
            Review
          </Btn>
        )}
      />
    </>
  );
}

export function Quiz({ test }) {
  const [left, setLeft] = useState(300);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const busy = useRef(false);

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    try {
      setResult(await run("submit", { id: test.id, answers }));
    } catch (e) {
      toast(errorText(e));
      busy.current = false;
    }
  }

  useEffect(() => {
    if (result || test.mode !== "Exam") return;
    if (left === 0) {
      submit();
      return;
    }
    const timer = setTimeout(() => setLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, result, test.mode]);

  return result ? (
    <div className="space-y-4">
      <h2>{result.score}%</h2>
      {(result.results || []).map((x) => (
        <article key={x.question} className="rounded-xl border border-[var(--line)] p-3">
          <b>
            {x.correct ? "✓" : "×"} {x.question}
          </b>
          <p className="m-0 mt-1 text-xs">{x.explanation}</p>
        </article>
      ))}
    </div>
  ) : (
    <div className="space-y-4">
      <p className="m-0">
        Classroom practice only ·{" "}
        {test.mode === "Exam" ? `${left} seconds` : "Untimed"}
      </p>
      {(test.items || []).map((x, j) => (
        <fieldset key={j} className="space-y-2 rounded-xl border border-[var(--line)] p-3">
          <legend className="px-1 text-sm font-semibold">
            {j + 1}. {x.question}
          </legend>
          {(x.choices || []).map((v, k) => (
            <label className="row" key={k}>
              <input
                type="radio"
                name={`q${j}`}
                onChange={() => {
                  const next = [...answers];
                  next[j] = k;
                  setAnswers(next);
                }}
              />
              {v}
            </label>
          ))}
        </fieldset>
      ))}
      <Button onClick={submit}>
        Submit test <ArrowRight />
      </Button>
    </div>
  );
}

export function Upload({ s, kind = "Identity" }) {
  const [type, setType] = useState(kind);
  const sigRef = useRef(null);

  async function handleUpload(file) {
    if (!file) return;
    try {
      const data = await uploadDocument(s, type, file);
      close();
      toast(`Stored privately · #${data.id}`);
    } catch (e) {
      toast(errorText(e));
    }
  }

  return (
    <div className="form">
      <select
        aria-label="Document type"
        value={type}
        onChange={(e) => setType(e.target.value)}
      >
        {[...new Set(["Identity", "Photo", "Address", "Signature", kind])].map(
          (x) => (
            <option key={x}>{x}</option>
          ),
        )}
      </select>
      {type === "Signature" ? (
        <>
          <SignatureCanvas
            ref={sigRef}
            canvasProps={{ className: "signature", height: 170, width: 310 }}
          />
          <Btn onClick={() => sigRef.current?.clear()}>Clear</Btn>
          <Button
            onClick={async () => {
              if (sigRef.current && !sigRef.current.isEmpty()) {
                const blob = await (
                  await fetch(sigRef.current.toDataURL())
                ).blob();
                handleUpload(blob);
              }
            }}
          >
            Save signature
          </Button>
        </>
      ) : (
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          onChange={(e) => handleUpload(e.target.files?.[0])}
        />
      )}
      <small>Private storage · maximum 5 MB</small>
    </div>
  );
}
