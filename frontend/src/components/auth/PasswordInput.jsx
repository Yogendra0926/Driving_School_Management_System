"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordInput({
  label,
  name,
  id,
  value,
  onChange,
  placeholder = "",
  autoComplete = "current-password",
  minLength,
  maxLength = 128,
  required = true,
  disabled = false,
  className = "",
}) {
  const [visible, setVisible] = useState(false);
  const inputId = id || name;

  return (
    <label htmlFor={inputId} className="pw-label">
      {label && <span>{label}</span>}
      <div className="pw-field">
        <input
          id={inputId}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          className={`pw-input ${className}`.trim()}
        />
        <button
          type="button"
          className="pw-toggle"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          disabled={disabled}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </label>
  );
}
