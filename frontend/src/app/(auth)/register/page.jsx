"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";
import {
  maskEmailAddress,
  registerStudent,
  resendRegistrationOtp,
  verifyRegistration,
} from "@/services/authService";
import { errorText } from "@/services/api";
import { today } from "@/utils/format";
import { Btn } from "@/components/ui/Button";
import {
  AuthCard,
  AuthHeader,
  ErrorMessage,
  LoadingButton,
  SuccessMessage,
} from "@/components/auth/AuthMessages";
import { OTPInput } from "@/components/auth/OTPInput";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrengthIndicator } from "@/components/auth/PasswordStrengthIndicator";
import { ResendOTPTimer } from "@/components/auth/ResendOTPTimer";

const INITIAL_FORM = {
  name: "",
  dob: "",
  email: "",
  phone: "",
  address: "",
  emergencyName: "",
  emergency: "",
  vehicleType: "Undecided",
  licence: "None",
  timing: "Flexible",
  pickup: "",
  female: false,
  password: "",
  confirm: "",
};

function RegisterForm() {
  const searchParams = useSearchParams();
  const queryString = searchParams?.toString();
  const suffix = queryString ? `?${queryString}` : "";

  const [stage, setStage] = useState(1); // 1: profile, 2: preferences/password, 3: OTP verify, 4: verified success
  const [form, setForm] = useState(INITIAL_FORM);
  const [otpCode, setOtpCode] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [cooldown, setCooldown] = useState(60);
  const [expiryMinutes, setExpiryMinutes] = useState(5);
  const [timerKey, setTimerKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function buildPayload() {
    const { confirm, ...payload } = form;
    void confirm;
    return {
      ...payload,
      email: payload.email.trim().toLowerCase(),
      name: payload.name.trim(),
      address: payload.address.trim(),
      emergencyName: payload.emergencyName.trim(),
      pickup: payload.pickup.trim(),
      female: Boolean(payload.female),
    };
  }

  async function handleStageSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");

    if (stage === 1) {
      if (form.phone === form.emergency) {
        setError("Emergency phone number must be different from your mobile number.");
        return;
      }
      setStage(2);
      return;
    }

    if (stage === 2) {
      if (form.password.length < 10) {
        setError("Password must be at least 10 characters long.");
        return;
      }
      if (form.password !== form.confirm) {
        setError("Passwords do not match.");
        return;
      }
      setBusy(true);
      try {
        const res = await registerStudent(buildPayload());
        setMaskedEmail(res?.masked_email || maskEmailAddress(form.email));
        setCooldown(res?.resend_after || 60);
        setExpiryMinutes(Math.max(1, Math.round((res?.expires_in || 300) / 60)));
        setOtpCode("");
        setTimerKey((k) => k + 1);
        setNotice("We sent a 6-digit verification code to your email address.");
        setStage(3);
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    if (otpCode.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }
    setBusy(true);
    try {
      await verifyRegistration({ ...buildPayload(), code: otpCode });
      setStage(4);
      const loginParams = new URLSearchParams(searchParams?.toString() || "");
      loginParams.set("verified", "1");
      loginParams.set("email", form.email.trim().toLowerCase());
      setTimeout(() => {
        window.location.assign(`/login?${loginParams.toString()}`);
      }, 1400);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function handleResendOtp() {
    setError("");
    setNotice("");
    try {
      const res = await resendRegistrationOtp(buildPayload());
      setOtpCode("");
      setNotice("A new 6-digit verification code has been sent. Previous codes are now invalid.");
      setTimerKey((k) => k + 1);
      return res?.resend_after || 60;
    } catch (err) {
      setError(errorText(err));
      return 10;
    }
  }

  if (stage === 4) {
    return (
      <AuthCard>
        <AuthHeader />
        <div className="auth-success-hero">
          <div className="auth-success-icon">
            <CheckCircle2 size={28} />
          </div>
          <h1>Email verified!</h1>
          <p className="auth-subtitle">
            Your Drivora learner account is now active. Redirecting you to sign in…
          </p>
          <LoadingButton
            type="button"
            onClick={() => {
              const p = new URLSearchParams(searchParams?.toString() || "");
              p.set("verified", "1");
              p.set("email", form.email.trim().toLowerCase());
              window.location.assign(`/login?${p.toString()}`);
            }}
          >
            Go to sign in
          </LoadingButton>
        </div>
      </AuthCard>
    );
  }

  if (stage === 3) {
    return (
      <AuthCard>
        <AuthHeader
          stepText="Step 3 of 3"
          title="Verify your email"
          subtitle="Enter the 6-digit verification code sent to:"
        />
        <div className="auth-steps-bar" aria-hidden="true">
          <span className="done" />
          <span className="done" />
          <span className="active" />
        </div>
        <div className="otp-email-pill">
          <Mail size={16} />
          <span>{maskedEmail || maskEmailAddress(form.email)}</span>
        </div>
        <form className="form" onSubmit={handleVerifyOtp}>
          <OTPInput
            value={otpCode}
            onChange={(val) => {
              setOtpCode(val);
              if (error) setError("");
            }}
            length={6}
            disabled={busy}
            hasError={Boolean(error)}
            idPrefix="reg-otp"
          />
          <div className="otp-meta">
            <span>Code expires in {expiryMinutes} minutes</span>
            <ResendOTPTimer
              initialSeconds={cooldown}
              resetKey={timerKey}
              onResend={handleResendOtp}
              disabled={busy}
            />
          </div>
          <SuccessMessage>{notice}</SuccessMessage>
          <ErrorMessage>{error}</ErrorMessage>
          <LoadingButton
            type="submit"
            loading={busy}
            loadingText="Verifying email…"
            disabled={otpCode.length !== 6}
          >
            Verify Email
          </LoadingButton>
          <Btn
            className="auth-divider-btn"
            disabled={busy}
            onClick={() => {
              setStage(1);
              setOtpCode("");
              setError("");
              setNotice("");
            }}
          >
            <ArrowLeft size={16} />
            Change email or edit details
          </Btn>
        </form>
        <div className="auth-links">
          <Link href={suffix ? `/login${suffix}` : "/login"}>
            Already registered? Sign in
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard wide>
      <AuthHeader
        stepText={`Step ${stage} of 3`}
        title={stage === 1 ? "Your learner profile" : "Make it yours"}
        subtitle={
          stage === 1
            ? "Tell FirstGear how to contact you. You will verify your email in the final step."
            : "Choose your lesson preferences and set a strong password."
        }
      />
      <div className="auth-steps-bar" aria-hidden="true">
        <span className={stage > 1 ? "done" : "active"} />
        <span className={stage === 2 ? "active" : ""} />
        <span />
      </div>
      <form className="form" onSubmit={handleStageSubmit}>
        <fieldset className="pairs" hidden={stage !== 1}>
          <label>
            Full name
            <input
              autoComplete="name"
              required={stage === 1}
              name="name"
              maxLength={120}
              pattern=".*\S.*"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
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
              required={stage === 1}
              value={form.dob}
              onChange={(e) => updateField("dob", e.target.value)}
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              maxLength={160}
              autoComplete="email"
              required={stage === 1}
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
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
              required={stage === 1}
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
            />
          </label>
          <label className="wide">
            Residential address
            <textarea
              name="address"
              autoComplete="street-address"
              minLength={5}
              maxLength={250}
              required={stage === 1}
              value={form.address}
              onChange={(e) => updateField("address", e.target.value)}
            />
          </label>
          <label>
            Emergency contact name
            <input
              name="emergencyName"
              minLength={2}
              maxLength={100}
              required={stage === 1}
              value={form.emergencyName}
              onChange={(e) => updateField("emergencyName", e.target.value)}
            />
          </label>
          <label>
            Emergency phone
            <input
              name="emergency"
              type="tel"
              placeholder="Different mobile number"
              pattern="[6-9][0-9]{9}"
              required={stage === 1}
              value={form.emergency}
              onChange={(e) => updateField("emergency", e.target.value)}
            />
          </label>
        </fieldset>

        {stage === 2 && (
          <fieldset className="pairs">
            <label>
              Vehicle preference
              <select
                name="vehicleType"
                value={form.vehicleType}
                onChange={(e) => updateField("vehicleType", e.target.value)}
              >
                <option>Car</option>
                <option>Scooter</option>
                <option>Undecided</option>
              </select>
            </label>
            <label>
              Licence status
              <select
                name="licence"
                value={form.licence}
                onChange={(e) => updateField("licence", e.target.value)}
              >
                <option value="None">No licence yet</option>
                <option value="Learner">Learner’s licence</option>
                <option value="Full">Full driving licence</option>
              </select>
            </label>
            <label>
              Preferred time
              <select
                name="timing"
                value={form.timing}
                onChange={(e) => updateField("timing", e.target.value)}
              >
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
                value={form.pickup}
                onChange={(e) => updateField("pickup", e.target.value)}
              />
            </label>
            <label className="wide">
              <input
                name="female"
                type="checkbox"
                checked={form.female}
                onChange={(e) => updateField("female", e.target.checked)}
              />
              Require a woman instructor
            </label>
            <div>
              <PasswordInput
                id="reg-password"
                name="password"
                label="Password"
                autoComplete="new-password"
                minLength={10}
                placeholder="At least 10 characters"
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                disabled={busy}
              />
            </div>
            <div>
              <PasswordInput
                id="reg-confirm"
                name="confirm"
                label="Confirm password"
                autoComplete="new-password"
                minLength={10}
                placeholder="Re-enter password"
                value={form.confirm}
                onChange={(e) => updateField("confirm", e.target.value)}
                disabled={busy}
              />
            </div>
            <div className="wide">
              <PasswordStrengthIndicator password={form.password} />
            </div>
          </fieldset>
        )}

        <ErrorMessage>{error}</ErrorMessage>
        <div className="between">
          {stage === 2 && (
            <Btn
              disabled={busy}
              onClick={() => {
                setStage(1);
                setError("");
              }}
            >
              <ArrowLeft size={16} /> Back
            </Btn>
          )}
          <LoadingButton
            type="submit"
            loading={busy}
            loadingText="Sending verification code…"
            fullWidth={false}
          >
            <span>{stage === 1 ? "Continue" : "Send Verification Code"}</span>
            <ArrowRight size={16} />
          </LoadingButton>
        </div>
      </form>
      <div className="auth-links">
        <Link href={suffix ? `/login${suffix}` : "/login"}>
          Already registered? Sign in
        </Link>
      </div>
    </AuthCard>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="skeleton">Loading…</div>}>
      <RegisterForm />
    </Suspense>
  );
}
