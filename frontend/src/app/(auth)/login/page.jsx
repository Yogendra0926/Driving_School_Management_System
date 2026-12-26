"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginUser } from "@/services/authService";
import { getDashboardHomeForRole } from "@/config/navigation";
import { Brand } from "@/components/ui/Brand";
import { DynamicForm } from "@/components/ui/DynamicForm";

function LoginForm() {
  const searchParams = useSearchParams();
  const hasCourse = searchParams?.has("course");
  const isReset = searchParams?.get("reset") === "1";
  const queryString = searchParams?.toString();
  const suffix = queryString ? `?${queryString}` : "";

  return (
    <section className="panel">
      <Brand subtitle />
      <h1>Welcome back</h1>
      {isReset && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          Password changed. Sign in with your new password.
        </p>
      )}
      <p>FirstGear Driving School · Pune</p>
      <DynamicForm
        action={async (credentials) => {
          const data = await loginUser(credentials);
          const target = getDashboardHomeForRole(data.role, suffix);
          window.location.assign(target);
        }}
        fields={["email:email", ["password", "password", "Password"]]}
        button="Sign in"
      />
      <div className="section">
        <Link href="/forgot-password">Forgot password?</Link>
      </div>
      <Link href={hasCourse ? `/register${suffix}` : "/register"}>
        New learner? Register here
      </Link>
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="skeleton">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
