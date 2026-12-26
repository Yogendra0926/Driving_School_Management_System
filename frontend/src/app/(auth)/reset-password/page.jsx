"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resetPassword } from "@/services/authService";
import { toast } from "@/utils/modalHelpers";
import { Brand } from "@/components/ui/Brand";
import { DynamicForm } from "@/components/ui/DynamicForm";

function ResetForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams?.get("email") || "";
  const initialCode = searchParams?.get("code") || "";

  return (
    <section className="panel">
      <Brand subtitle />
      <h1>Set a new password</h1>
      <p>Enter your email, single-use reset code, and new password.</p>
      <DynamicForm
        defaults={{ email: initialEmail, code: initialCode }}
        fields={[
          "email:email",
          "code:text:Reset code",
          ["password", "password", "New password", "At least 10 characters"],
          "confirm:password:Confirm password",
        ]}
        action={async (p) => {
          if (p.password !== p.confirm) {
            throw new Error("Passwords do not match.");
          }
          await resetPassword({
            email: p.email,
            password: p.password,
            code: p.code,
          });
        }}
        done={() => {
          toast("Password changed. Sign in again.");
          window.location.replace("/login?reset=1");
        }}
        button="Reset password"
      />
      <div className="section flex justify-between text-xs">
        <Link href="/forgot-password">Need a reset code?</Link>
        <Link href="/login">Back to sign in</Link>
      </div>
    </section>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="skeleton">Loading…</div>}>
      <ResetForm />
    </Suspense>
  );
}
