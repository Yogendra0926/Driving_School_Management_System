"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { resetPassword } from "@/services/authService";
import { errorText } from "@/services/api";
import {
  AuthCard,
  AuthHeader,
  ErrorMessage,
  LoadingButton,
} from "@/components/auth/AuthMessages";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrengthIndicator } from "@/components/auth/PasswordStrengthIndicator";

function ResetForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams?.get("email") || "";
  const initialToken = searchParams?.get("token") || "";
  const initialCode = searchParams?.get("code") || "";

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (password.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!initialToken && !code.trim()) {
      setError("Please provide your verification code or request a new reset code.");
      return;
    }
    setBusy(true);
    try {
      await resetPassword({
        email: email.trim().toLowerCase(),
        password,
        confirm_password: confirmPassword,
        reset_token: initialToken,
        code: initialToken ? "" : code.trim(),
      });
      setDone(true);
      setTimeout(() => {
        window.location.replace(
          `/login?reset=1&email=${encodeURIComponent(email.trim().toLowerCase())}`,
        );
      }, 1600);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  if (done) {
    return (
      <AuthCard>
        <AuthHeader />
        <div className="auth-success-hero">
          <div className="auth-success-icon">
            <CheckCircle2 size={28} />
          </div>
          <h1>Password updated!</h1>
          <p className="auth-subtitle">
            Your password has been changed and all previous sessions were signed out.
          </p>
          <LoadingButton
            type="button"
            onClick={() =>
              window.location.replace(
                `/login?reset=1&email=${encodeURIComponent(email.trim().toLowerCase())}`,
              )
            }
          >
            Sign in with new password
          </LoadingButton>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <AuthHeader
        title="Set a new password"
        subtitle="Enter your email, verification code, and a strong new password."
      />
      <form className="form" onSubmit={handleSubmit}>
        <label htmlFor="reset-email">
          <span>Email address</span>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy}
          />
        </label>
        {!initialToken && (
          <label htmlFor="reset-code">
            <span>Verification or recovery code</span>
            <input
              id="reset-code"
              type="text"
              autoComplete="one-time-code"
              placeholder="Enter 6-digit OTP or recovery code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              disabled={busy}
            />
          </label>
        )}
        <div>
          <PasswordInput
            id="reset-new-password"
            name="password"
            label="New password"
            autoComplete="new-password"
            minLength={10}
            placeholder="At least 10 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
          />
          <PasswordStrengthIndicator password={password} />
        </div>
        <PasswordInput
          id="reset-confirm-password"
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          minLength={10}
          placeholder="Re-enter your new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={busy}
        />
        <ErrorMessage>{error}</ErrorMessage>
        <LoadingButton
          type="submit"
          loading={busy}
          loadingText="Resetting password…"
        >
          Reset Password
        </LoadingButton>
      </form>
      <div className="auth-links">
        <Link href="/forgot-password">Need a reset code?</Link>
        <Link href="/login">Back to sign in</Link>
      </div>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="skeleton">Loading…</div>}>
      <ResetForm />
    </Suspense>
  );
}
