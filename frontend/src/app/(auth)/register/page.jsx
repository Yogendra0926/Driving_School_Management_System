"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { registerStudent } from "@/services/authService";
import { errorText } from "@/services/api";
import { today } from "@/utils/format";
import { Brand } from "@/components/ui/Brand";
import { Button, Btn } from "@/components/ui/Button";

function RegisterForm() {
  const searchParams = useSearchParams();
  const queryString = searchParams?.toString();
  const suffix = queryString ? `?${queryString}` : "";

  const [stage, setStage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    const el = e.currentTarget;
    setError("");
    if (stage === 1) {
      setStage(2);
      return;
    }
    const data = Object.fromEntries(new FormData(el));
    if (data.password !== data.confirm) {
      setError("Passwords do not match.");
      return;
    }
    delete data.confirm;
    data.female = Boolean(data.female);
    setBusy(true);
    try {
      await registerStudent(data);
      window.location.assign(`/app/Courses${suffix}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <section className="panel signup">
      <div className="between">
        <Brand subtitle />
        <small>Step {stage} of 2</small>
      </div>
      <progress max="2" value={stage} />
      <h1>{stage === 1 ? "Your learner profile" : "Make it yours"}</h1>
      <p>
        {stage === 1
          ? "Tell FirstGear how to contact you. You’ll choose a course after registration."
          : "Choose your lesson preferences and set a password."}
      </p>
      <form className="form" onSubmit={submit}>
        <fieldset className="pairs" hidden={stage !== 1}>
          <label>
            Full name
            <input
              autoComplete="name"
              required
              name="name"
              maxLength={120}
              pattern=".*\S.*"
            />
          </label>
          <label>
            Date of birth
            <input
              name="dob"
              autoComplete="bday"
              type="date"
              min="1900-01-01"
              max={today(-1)}
              required
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              maxLength={160}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Mobile number
            <input
              name="phone"
              autoComplete="tel-national"
              type="tel"
              pattern="[6-9][0-9]{9}"
              placeholder="10-digit mobile number"
              required
            />
          </label>
          <label className="wide">
            Residential address
            <textarea
              name="address"
              autoComplete="street-address"
              minLength={5}
              maxLength={250}
              required
            />
          </label>
          <label>
            Emergency contact name
            <input
              name="emergencyName"
              minLength={2}
              maxLength={100}
              required
            />
          </label>
          <label>
            Emergency phone
            <input
              name="emergency"
              type="tel"
              placeholder="Different mobile number"
              pattern="[6-9][0-9]{9}"
              required
            />
          </label>
        </fieldset>

        {stage === 2 && (
          <fieldset className="pairs">
            <label>
              Vehicle preference
              <select name="vehicleType" defaultValue="Undecided">
                <option>Car</option>
                <option>Scooter</option>
                <option>Undecided</option>
              </select>
            </label>
            <label>
              Licence status
              <select name="licence">
                <option value="None">No licence yet</option>
                <option value="Learner">Learner’s licence</option>
                <option value="Full">Full driving licence</option>
              </select>
            </label>
            <label>
              Preferred time
              <select name="timing">
                <option>Flexible</option>
                <option>Morning</option>
                <option>Evening</option>
              </select>
            </label>
            <label>
              Pickup address · optional
              <input
                name="pickup"
                maxLength={250}
                placeholder="For home pickup"
              />
            </label>
            <label className="wide">
              <input name="female" type="checkbox" />
              Require a woman instructor
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                placeholder="At least 10 characters"
                required
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                name="confirm"
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                required
              />
            </label>
          </fieldset>
        )}

        {error && <div role="alert">{error}</div>}
        <div className="between">
          {stage === 2 && (
            <Btn
              disabled={busy}
              onClick={() => {
                setStage(1);
                setError("");
              }}
            >
              Back
            </Btn>
          )}
          <Button disabled={busy}>
            {busy
              ? "Creating account…"
              : stage === 1
                ? "Continue"
                : "Register"}{" "}
            <ArrowRight />
          </Button>
        </div>
      </form>
      <Link href={suffix ? `/login${suffix}` : "/login"}>
        Already registered? Sign in
      </Link>
    </section>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="skeleton">Loading…</div>}>
      <RegisterForm />
    </Suspense>
  );
}
