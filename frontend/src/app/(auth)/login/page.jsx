"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginUser } from "@/services/authService";
import { errorText } from "@/services/api";
import { getDashboardHomeForRole } from "@/config/navigation";
import {
  AuthCard,
  AuthHeader,
  ErrorMessage,
  LoadingButton,
  SuccessMessage,
} from "@/components/auth/AuthMessages";
import { PasswordInput } from "@/components/auth/PasswordInput";

function LoginForm() {
  const searchParams = useSearchParams();
  const hasCourse = searchParams?.has("course");
  const isReset = searchParams?.get("reset") === "1";
  const isVerified = searchParams?.get("verified") === "1";
  const prefillEmail = searchParams?.get("email") || "";
  const queryString = searchParams?.toString();
  const suffix = queryString ? `?${queryString}` : "";

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const data = await loginUser({ email: email.trim(), password });
      const target = getDashboardHomeForRole(data.role, suffix);
      window.location.assign(target);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <AuthCard>
      <AuthHeader
        title="Welcome back"
        subtitle="FirstGear Driving School · Pune"
      />
      {isVerified && (
        <SuccessMessage>
          Email verified successfully. Sign in to access your Drivora account.
        </SuccessMessage>
      )}
      {isReset && (
        <SuccessMessage>
          Password changed successfully. Sign in with your new password.
        </SuccessMessage>
      )}
      <form className="form" onSubmit={handleSubmit}>
        <label htmlFor="login-email">
          <span>Email address</span>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy}
          />
        </label>
        <PasswordInput
          id="login-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
        />
        <div className="auth-forgot-row">
          <Link href="/forgot-password" className="auth-forgot-link">
            Forgot Password?
          </Link>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        <LoadingButton
          type="submit"
          loading={busy}
          loadingText="Signing in…"
        >
          Sign in
        </LoadingButton>
      </form>
      <div className="auth-links">
        <Link href={hasCourse ? `/register${suffix}` : "/register"}>
          New learner? Register here
        </Link>
        <Link href="/">Back to home</Link>
      </div>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="skeleton">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
