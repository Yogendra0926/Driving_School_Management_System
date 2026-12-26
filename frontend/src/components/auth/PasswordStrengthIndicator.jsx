"use client";

import { Check, Circle } from "lucide-react";

export function getPasswordStrength(password = "") {
  const checks = [
    { key: "len", label: "At least 10 characters", met: password.length >= 10 },
    { key: "upper", label: "Uppercase letter", met: /[A-Z]/.test(password) },
    { key: "lower", label: "Lowercase letter", met: /[a-z]/.test(password) },
    { key: "num", label: "Number", met: /[0-9]/.test(password) },
    { key: "sym", label: "Special symbol", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.met).length;
  const level =
    password.length === 0
      ? { label: "", color: "transparent", width: "0%" }
      : score <= 2
        ? { label: "Weak", color: "#dc2626", width: "28%" }
        : score === 3
          ? { label: "Fair", color: "#d97706", width: "54%" }
          : score === 4
            ? { label: "Good", color: "#2159e8", width: "78%" }
            : { label: "Strong", color: "#04765d", width: "100%" };
  return { checks, score, level };
}

export function PasswordStrengthIndicator({ password = "" }) {
  if (!password) return null;
  const { checks, level } = getPasswordStrength(password);

  return (
    <div className="pw-strength" aria-live="polite">
      <div className="pw-strength-top">
        <span className="pw-strength-title">Password strength</span>
        <span className="pw-strength-label" style={{ color: level.color }}>
          {level.label}
        </span>
      </div>
      <div className="pw-strength-track">
        <div
          className="pw-strength-fill"
          style={{ width: level.width, backgroundColor: level.color }}
        />
      </div>
      <ul className="pw-strength-list">
        {checks.map((item) => (
          <li key={item.key} className={item.met ? "met" : ""}>
            {item.met ? <Check size={12} /> : <Circle size={10} />}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
