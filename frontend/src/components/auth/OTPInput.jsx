"use client";

import { useRef, useEffect } from "react";

export function OTPInput({
  value = "",
  onChange,
  length = 6,
  disabled = false,
  autoFocus = true,
  hasError = false,
  idPrefix = "otp",
}) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputsRef.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  function focusBox(idx) {
    const clamped = Math.max(0, Math.min(length - 1, idx));
    inputsRef.current[clamped]?.focus();
    inputsRef.current[clamped]?.select();
  }

  function updateValue(nextDigits) {
    onChange(nextDigits.join("").slice(0, length));
  }

  function handleChange(idx, e) {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      const next = [...digits];
      next[idx] = "";
      updateValue(next);
      return;
    }
    const next = [...digits];
    if (raw.length > 1) {
      // Handles mobile autofill / quick multi-digit input
      const chars = raw.slice(0, length).split("");
      chars.forEach((ch, offset) => {
        if (idx + offset < length) next[idx + offset] = ch;
      });
      updateValue(next);
      focusBox(Math.min(length - 1, idx + chars.length));
      return;
    }
    next[idx] = raw;
    updateValue(next);
    if (idx < length - 1) {
      focusBox(idx + 1);
    }
  }

  function handleKeyDown(idx, e) {
    if (e.key === "Backspace") {
      if (!digits[idx] && idx > 0) {
        e.preventDefault();
        const next = [...digits];
        next[idx - 1] = "";
        updateValue(next);
        focusBox(idx - 1);
      } else {
        const next = [...digits];
        next[idx] = "";
        updateValue(next);
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      focusBox(idx - 1);
    } else if (e.key === "ArrowRight" && idx < length - 1) {
      e.preventDefault();
      focusBox(idx + 1);
    }
  }

  function handlePaste(e) {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!pasted) return;
    const next = Array.from({ length }, (_, idx) => pasted[idx] || "");
    updateValue(next);
    focusBox(Math.min(length - 1, pasted.length));
  }

  return (
    <div
      className={`otp-boxes ${hasError ? "otp-boxes-error" : ""}`}
      role="group"
      aria-label={`${length}-digit verification code`}
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          id={`${idPrefix}-${idx}`}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={length}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${idx + 1} of ${length}`}
          aria-invalid={hasError ? "true" : undefined}
          className="otp-box"
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
