"use client";

import { useEffect, useId, useState } from "react";

export function EmailCode({ delivery, resend, busy, recovery = false }) {
  const [remaining, setRemaining] = useState(delivery.resend_after);
  const help = useId();

  useEffect(() => {
    const deadline = Date.now() + delivery.resend_after * 1000;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [delivery]);

  return (
    <div className="otp-field">
      <label>
        6-digit email code
        <input
          name="code"
          className="otp-input"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          aria-describedby={help}
          autoFocus
          required
        />
      </label>
      <div className="between">
        <small id={help}>Valid for {delivery.expires_in / 60} minutes.</small>
        <button
          type="button"
          className="otp-resend"
          disabled={busy || remaining > 0}
          onClick={resend}
        >
          {remaining ? "Resend in " + remaining + "s" : "Resend code"}
        </button>
      </div>
      <p className="otp-note" role="status">
        {recovery
          ? "If this account is active, check your inbox and spam folder."
          : "Enter the latest code from Drivora. Check your spam folder too."}
      </p>
    </div>
  );
}
