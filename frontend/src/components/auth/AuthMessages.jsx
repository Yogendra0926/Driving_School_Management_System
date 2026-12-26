"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Brand } from "@/components/ui/Brand";

export function AuthCard({ children, wide = false }) {
  return (
    <section className={`panel ${wide ? "signup" : "auth-card"}`}>
      {children}
    </section>
  );
}

export function AuthHeader({ title, subtitle, stepText }) {
  return (
    <>
      <div className="between">
        <Brand subtitle />
        {stepText && <small className="auth-step">{stepText}</small>}
      </div>
      {title && <h1>{title}</h1>}
      {subtitle && <p className="auth-subtitle">{subtitle}</p>}
    </>
  );
}

export function SuccessMessage({ children }) {
  if (!children) return null;
  return (
    <div role="status" className="auth-alert-success">
      <CheckCircle2 size={17} />
      <span>{children}</span>
    </div>
  );
}

export function ErrorMessage({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="auth-alert-error">
      <AlertCircle size={17} />
      <span>{children}</span>
    </div>
  );
}

export function LoadingButton({
  loading = false,
  loadingText = "Please wait…",
  fullWidth = true,
  children,
  disabled,
  className = "",
  ...props
}) {
  return (
    <Button
      disabled={loading || disabled}
      className={`${fullWidth ? "w-full" : ""} ${className}`.trim()}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 size={16} className="animate-spin" />
          <span>{loadingText}</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}
