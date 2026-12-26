"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import {
  maskEmailAddress,
  requestPasswordReset,
  resendResetOtp,
  resetPassword,
  verifyResetOtp,
} from "@/services/authService";
import { errorText } from "@/services/api";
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

const GENERIC_SENT_MSG =
  "If an account exists with this email address, a verification code has been sent.";

export default function ForgotPasswordPage() {
  // Stage: 1 = email request, 2 = OTP verification, 3 = set new password, 4 = success
  const [stage, setStage] = useState(1);
  const [deliveryMode, setDeliveryMode] = useState("email"); // "email" | "office"
  const [email, setEmail] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [officeCode, setOfficeCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [cooldown, setCooldown] = useState(60);
  const [expiryMinutes, setExpiryMinutes] = useState(5);
  const [timerKey, setTimerKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleRequestSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const normalized = email.trim().toLowerCase();
      const res = await requestPasswordReset({ email: normalized });
      setEmail(normalized);
      setMaskedEmail(res?.masked_email || maskEmailAddress(normalized));
      setDeliveryMode(res?.delivery || "email");
      setCooldown(res?.resend_after || 60);
      setExpiryMinutes(Math.max(1, Math.round((res?.expires_in || 300) / 60)));
      setOtpCode("");
      setOfficeCode("");
      setResetToken("");
      setTimerKey((k) => k + 1);
      setNotice(res?.message || GENERIC_SENT_MSG);
      setStage(res?.delivery === "office" ? 3 : 2);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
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
      const res = await verifyResetOtp({ email, code: otpCode });
      setResetToken(res.reset_token);
      setNotice("Code verified. Choose a strong new password for your account.");
      setStage(3);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleResendOtp() {
    setError("");
    setNotice("");
    try {
      const res = await resendResetOtp({ email });
      setOtpCode("");
      setNotice(res?.message || GENERIC_SENT_MSG);
      setTimerKey((k) => k + 1);
      return res?.resend_after || 60;
    } catch (err) {
      setError(errorText(err));
      return 10;
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    if (password.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await resetPassword({
        email,
        password,
        confirm_password: confirmPassword,
        reset_token: deliveryMode === "office" ? "" : resetToken,
        code: deliveryMode === "office" ? officeCode.trim() : "",
      });
      setStage(4);
      setTimeout(() => {
        window.location.replace(
          `/login?reset=1&email=${encodeURIComponent(email)}`,
        );
      }, 1600);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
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
          <h1>Password updated!</h1>
          <p className="auth-subtitle">
            Your password has been changed and all previous sessions were signed out.
            A confirmation email has been sent if email delivery is enabled.
          </p>
          <LoadingButton
            type="button"
            onClick={() =>
              window.location.replace(
                `/login?reset=1&email=${encodeURIComponent(email)}`,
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
        stepText={`Step ${stage} of 3`}
        title={
          stage === 1
            ? "Forgot password?"
            : stage === 2
              ? "Verify reset code"
              : "Set a new password"
        }
        subtitle={
          stage === 1
            ? "Enter your registered email address and we will send a single-use verification code."
            : stage === 2
              ? "Enter the 6-digit verification code sent to:"
              : deliveryMode === "office"
                ? "Enter the recovery code provided by the school office and choose a new password."
                : "Create a strong new password for your Drivora account."
        }
      />
      <div className="auth-steps-bar" aria-hidden="true">
        <span className={stage > 1 ? "done" : "active"} />
        <span className={stage > 2 ? "done" : stage === 2 ? "active" : ""} />
        <span className={stage === 3 ? "active" : ""} />
      </div>

      {stage === 1 && (
        <form className="form" onSubmit={handleRequestSubmit}>
          <label htmlFor="forgot-email">
            <span>Registered email address</span>
            <input
              id="forgot-email"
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
          <ErrorMessage>{error}</ErrorMessage>
          <LoadingButton
            type="submit"
            loading={busy}
            loadingText="Sending verification code…"
          >
            Send Reset Code
          </LoadingButton>
          <Btn
            className="auth-divider-btn"
            disabled={busy}
            onClick={() => {
              setDeliveryMode("office");
              setError("");
              setNotice("");
              setStage(3);
            }}
          >
            I have a recovery code from the office
          </Btn>
        </form>
      )}

      {stage === 2 && (
        <>
          <div className="otp-email-pill">
            <Mail size={16} />
            <span>{maskedEmail || maskEmailAddress(email)}</span>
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
              idPrefix="reset-otp"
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
              loadingText="Verifying code…"
              disabled={otpCode.length !== 6}
            >
              Verify Code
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
              Use a different email
            </Btn>
          </form>
        </>
      )}

      {stage === 3 && (
        <form className="form" onSubmit={handleResetSubmit}>
          {deliveryMode === "office" && (
            <>
              <label htmlFor="reset-office-email">
                <span>Account email</span>
                <input
                  id="reset-office-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={busy}
                />
              </label>
              <label htmlFor="reset-office-code">
                <span>Office recovery code</span>
                <input
                  id="reset-office-code"
                  type="text"
                  autoComplete="one-time-code"
                  placeholder="Enter 16-character recovery code"
                  value={officeCode}
                  onChange={(e) => setOfficeCode(e.target.value)}
                  required
                  disabled={busy}
                />
              </label>
            </>
          )}
          <div>
            <PasswordInput
              id="new-password"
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
            id="confirm-new-password"
            name="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            minLength={10}
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={busy}
          />
          <SuccessMessage>{notice}</SuccessMessage>
          <ErrorMessage>{error}</ErrorMessage>
          <LoadingButton
            type="submit"
            loading={busy}
            loadingText="Resetting password…"
          >
            Reset Password
          </LoadingButton>
          <Btn
            className="auth-divider-btn"
            disabled={busy}
            onClick={() => {
              setStage(1);
              setResetToken("");
              setOtpCode("");
              setError("");
              setNotice("");
            }}
          >
            <ArrowLeft size={16} />
            Start over
          </Btn>
        </form>
      )}

      <div className="auth-links">
        <Link href="/login">Back to sign in</Link>
        <Link href="/register">Create an account</Link>
      </div>
    </AuthCard>
  );
}
