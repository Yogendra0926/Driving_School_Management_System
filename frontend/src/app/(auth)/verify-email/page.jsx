"use client";

import Link from "next/link";
import { ArrowRight, MailCheck } from "lucide-react";
import { AuthCard, AuthHeader } from "@/components/auth/AuthMessages";
import { Button } from "@/components/ui/Button";

export default function VerifyEmailPage() {
  return (
    <AuthCard>
      <AuthHeader
        title="Verify your email"
        subtitle="New learner accounts must verify their email address with a 6-digit one-time code before signing in."
      />
      <div className="auth-success-hero">
        <div
          className="auth-success-icon"
          style={{
            background: "var(--soft)",
            color: "var(--blue)",
            borderColor: "var(--line)",
          }}
        >
          <MailCheck size={28} />
        </div>
        <p className="auth-subtitle">
          If you have not yet entered your registration OTP, restart registration
          with the same email address to request a fresh 6-digit verification code.
        </p>
        <Button asChild className="w-full">
          <Link href="/register">
            Continue to registration <ArrowRight size={16} />
          </Link>
        </Button>
      </div>
      <div className="auth-links">
        <Link href="/login">Already verified? Sign in</Link>
        <Link href="/forgot-password">Forgot Password?</Link>
      </div>
    </AuthCard>
  );
}
