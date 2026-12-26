"use client";

import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";

export function ResendOTPTimer({
  initialSeconds = 60,
  onResend,
  disabled = false,
  resetKey = 0,
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setSecondsLeft(initialSeconds);
  }, [initialSeconds, resetKey]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  async function handleClick() {
    if (secondsLeft > 0 || sending || disabled) return;
    setSending(true);
    try {
      const nextCooldown = await onResend();
      setSecondsLeft(
        typeof nextCooldown === "number" && nextCooldown > 0
          ? nextCooldown
          : initialSeconds,
      );
    } finally {
      setSending(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="otp-resend-row">
      {secondsLeft > 0 ? (
        <span className="otp-countdown" aria-live="polite">
          Resend code in <strong>{mm}:{ss}</strong>
        </span>
      ) : (
        <button
          type="button"
          className="otp-resend"
          onClick={handleClick}
          disabled={sending || disabled}
        >
          <RotateCw size={14} className={sending ? "animate-spin" : ""} />
          <span>{sending ? "Sending new code…" : "Resend OTP"}</span>
        </button>
      )}
    </div>
  );
}
