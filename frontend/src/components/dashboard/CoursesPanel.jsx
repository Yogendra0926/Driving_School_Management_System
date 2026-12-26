"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bike,
  CarFront,
  ShieldCheck,
  Route,
  ArrowRight,
  Check,
} from "lucide-react";
import { run, errorText } from "@/services/api";
import { fetchAvailability, openRazorpayCheckout } from "@/services/schoolService";
import { inr, today } from "@/utils/format";
import { show, form, confirm, toast, close } from "@/utils/modalHelpers";
import { Button, Btn } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";

function Order({ course, d }) {
  const refresher = course.name.startsWith("Refresher");
  const [qty, setQty] = useState("1");
  const [half, setHalf] = useState(false);
  const [method, setMethod] = useState("Cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [whole, fraction = ""] = String(course.price).split(".");
  const base =
    (Number(whole) * 100 + Number(fraction.padEnd(2, "0"))) * Number(qty || 1);
  const product = base * d.settings.tax;
  const floor = Math.floor(product / 100);
  const tax =
    product % 100 === 50 ? floor + (floor % 2) : Math.round(product / 100);
  const total = base + tax;
  const cents = half ? Math.round(total / 2) : total;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await run("buy", {
        course: course.id,
        units: Number(qty),
        licensed: refresher,
        method,
        half,
        total: (total / 100).toFixed(2),
      });
      close();
      if (result.method === "Razorpay test") {
        await openRazorpayCheckout();
        return;
      }
      if (method === "Local demo") {
        show(
          "Enrollment confirmed",
          <div className="space-y-4">
            <p className="m-0">
              {course.name} · {inr(cents / 100)} recorded in demo mode. No money
              moved.
            </p>
            <Btn asChild>
              <a href={`/api/report/${d.me.id}`}>Download invoice</a>
            </Btn>
          </div>,
        );
      } else {
        toast("Course requested. Pay at FirstGear to activate your lessons.");
      }
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      {refresher && (
        <>
          <label>
            Number of lessons
            <input
              type="number"
              min={1}
              max={100}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              required
            />
          </label>
          <label>
            <input type="checkbox" required />I hold a driving licence
          </label>
        </>
      )}
      <div className="summary">
        {[
          ["Course fee", base],
          [`GST (${d.settings.tax}%)`, tax],
          ["Total", total],
        ].map(([k, v]) => (
          <div key={k} className="between">
            <span>{k}</span>
            <strong>{inr(Number(v) / 100)}</strong>
          </div>
        ))}
      </div>
      <label>
        Payment plan
        <select
          value={half ? "half" : "full"}
          onChange={(e) => setHalf(e.target.value === "half")}
        >
          <option value="full">Full payment</option>
          <option value="half">50% now, balance later</option>
        </select>
      </label>
      <label>
        Payment method
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          {["Cash", "UPI", "Card"].map((k) => (
            <option value={k} key={k}>
              {k} at school
            </option>
          ))}
          {d.localCheckout && <option>Local demo</option>}
          {d.localCheckout && d.razor && <option>Razorpay test</option>}
        </select>
      </label>
      <small>
        {method === "Local demo"
          ? "This records a simulated payment and activates your course. No real money moves."
          : method === "Razorpay test"
            ? "Sandbox checkout. Your course activates after verification."
            : "Pay at the school. Your enrollment starts when staff verify the payment."}
      </small>
      <div className="between">
        <b>Due now</b>
        <b>{inr(cents / 100)}</b>
      </div>
      {half && <small>Remaining balance {inr((total - cents) / 100)}</small>}
      {error && <div role="alert">{error}</div>}
      <Button disabled={busy}>
        {busy
          ? "Saving…"
          : method === "Local demo"
            ? "Confirm demo payment"
            : method === "Razorpay test"
              ? "Open test checkout"
              : "Request enrollment"}
      </Button>
    </form>
  );
}

export function CoursesPanel({ d, active, docs, credits }) {
  const searchParams = useSearchParams();
  const pending = d.purchases.find((p) => p.status === "Pending");
  const ordered = d.courses.find((x) => x.id === pending?.course);
  const preferred = Number(searchParams?.get("course") || 0);

  return (
    <>
      {active ? (
        <div className="panel courseActive">
          <small>MY COURSE</small>
          <h2>{active.name}</h2>
          <p className="m-0">
            {credits(d.me.id)} practical lessons available ·{" "}
            {inr(d.balances[d.me.id])} outstanding
          </p>
          <div className="row">
            <Button asChild>
              <Link href="/app/Schedule">Find a lesson</Link>
            </Button>
            <Btn onClick={() => docs(d.me.id)}>Documents &amp; signature</Btn>
            <Btn asChild>
              <a href={`/api/report/${d.me.id}`}>Download invoice</a>
            </Btn>
          </div>
          <small>
            Contact the office for extra lessons or a course change.
          </small>
        </div>
      ) : pending ? (
        <div className="panel courseActive">
          <small>PAYMENT PENDING · #{pending.id}</small>
          <h2>{ordered?.name}</h2>
          <p className="m-0">
            {inr(pending.amount)} due now · {pending.method} ·{" "}
            {inr(pending.total)} total
          </p>
          {pending.method === "Razorpay test" ? (
            <Button onClick={openRazorpayCheckout}>Resume test checkout</Button>
          ) : (
            <p className="m-0">
              Pay at FirstGear and give the office this order number. Your
              lesson credits will appear after confirmation.
            </p>
          )}
          {!pending.gateway_ref && (
            <Btn
              onClick={() =>
                confirm("Cancel your request?", "cancelPurchase", {
                  id: pending.id,
                })
              }
            >
              Cancel request
            </Btn>
          )}
        </div>
      ) : (
        <div className="between">
          <p className="m-0">
            Select a course and pay in full or in two parts. All prices are
            before GST.
          </p>
          <Btn onClick={() => docs(d.me.id)}>Documents &amp; signature</Btn>
        </div>
      )}

      <div className="catalog">
        {[...d.courses]
          .sort(
            (a, b) => Number(b.id === preferred) - Number(a.id === preferred),
          )
          .map((c) => {
            const refresh = c.name.startsWith("Refresher");
            const Icon = refresh
              ? Route
              : c.kind === "Scooter"
                ? Bike
                : c.credits?.Assistance
                  ? ShieldCheck
                  : CarFront;
            const benefits = [
              `${c.credits?.Practical || 0} practical ${refresh ? "lesson" : "lessons"} · ${c.minutes} minutes each`,
              c.kind === "Car" ? "Dual-control car" : "Scooter",
              c.credits?.Theory
                ? c.kind === "Car"
                  ? "Theory classes & home pickup"
                  : "Road signs class"
                : null,
              c.credits?.Simulator
                ? `${c.credits.Simulator} simulator sessions`
                : null,
              c.credits?.Assistance
                ? "Licence forms, RTO booking & test-day vehicle"
                : null,
              refresh ? "For existing licence holders" : null,
            ].filter(Boolean);

            return (
              <article className="panel" key={c.id}>
                <div className="between">
                  <span className="courseIcon">
                    <Icon />
                  </span>
                  {(c.id === preferred ||
                    d.me.profile?.vehicleType === c.kind) &&
                    !active && <small>Matches your choice</small>}
                </div>
                <h3>{c.name}</h3>
                <h2>
                  {inr(c.price)} {refresh && <small>per lesson</small>}
                </h2>
                <ul>
                  {benefits.map((k) => (
                    <li key={k}>
                      <Check />
                      {k}
                    </li>
                  ))}
                </ul>
                {!active && !pending && (
                  <Button
                    onClick={() =>
                      show(`Buy ${c.name}`, <Order course={c} d={d} />)
                    }
                  >
                    Buy Course <ArrowRight />
                  </Button>
                )}
              </article>
            );
          })}
      </div>
    </>
  );
}

export function OrdersTable({ d, who }) {
  const pending = (d.purchases || []).filter((x) => x.status === "Pending");
  if (!pending.length) return null;

  return (
    <>
      <h3>Pending course payments</h3>
      <DataGrid
        rows={pending}
        cols={{
          Order: "id",
          Student: (x) => who(x.student),
          Course: (x) => d.courses.find((c) => c.id === x.course)?.name,
          Units: "units",
          Total: (x) => inr(x.total),
          Due: (x) => inr(x.amount),
          Method: "method",
        }}
        actions={(x) =>
          x.method === "Razorpay test" ? (
            "Awaiting gateway"
          ) : (
            <>
              <Btn
                onClick={() =>
                  form(
                    `Confirm ${inr(x.amount)} received from ${who(x.student)}?`,
                    "confirmPurchase",
                    ["reference:text:Unique receipt or transaction reference"],
                    { id: x.id },
                    undefined,
                    "Record payment & enrol",
                  )
                }
              >
                Confirm payment
              </Btn>
              <Btn
                onClick={() =>
                  confirm("Cancel course request?", "cancelPurchase", {
                    id: x.id,
                  })
                }
              >
                Cancel
              </Btn>
            </>
          )
        }
      />
    </>
  );
}

export function Availability({ me, book }) {
  const [day, setDay] = useState(today(1));
  const [female, setFemale] = useState(Boolean(me.profile?.female));

  const { data, isError } = useQuery({
    queryKey: ["availability", day, female],
    enabled: Boolean(day),
    queryFn: () => fetchAvailability({ day, female }),
  });

  return (
    <section className="panel">
      <div className="between">
        <h3>Available practical lessons · IST</h3>
        <div className="row">
          <input
            aria-label="Lesson date"
            type="date"
            min={today()}
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
          <label className="row">
            <input
              type="checkbox"
              checked={female}
              onChange={(e) => setFemale(e.target.checked)}
            />
            Woman instructor
          </label>
        </div>
      </div>
      <div className="row section">
        {isError
          ? "Could not check availability."
          : !day
            ? "Select a date"
            : !data
              ? "Checking times…"
              : !data.times?.length
                ? data.reason
                : data.times.map((t) => (
                    <Btn
                      key={t}
                      onClick={() =>
                        book(me.id, `${day}T${t}`, undefined, "book", female)
                      }
                    >
                      {t}
                    </Btn>
                  ))}
      </div>
    </section>
  );
}
