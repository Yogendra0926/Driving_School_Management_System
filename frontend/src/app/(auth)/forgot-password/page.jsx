"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordReset, resetPassword } from "@/services/authService";
import { toast } from "@/utils/modalHelpers";
import { Brand } from "@/components/ui/Brand";
import { Btn } from "@/components/ui/Button";
import { DynamicForm } from "@/components/ui/DynamicForm";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState("");

  return (
    <section className="panel">
      <Brand subtitle />
      <h1>{mode ? "Set a new password" : "Forgot password?"}</h1>
      {!mode ? (
        <div className="space-y-4">
          <p className="m-0">
            Enter your account email to request a single-use reset code.
          </p>
          <DynamicForm
            key="request"
            fields={["email:email"]}
            action={async (p) => {
              const res = await requestPasswordReset(p);
              setEmail(p.email);
              return res;
            }}
            done={(d) => setMode(d.delivery)}
            button="Request reset code"
          />
          <Btn onClick={() => setMode("existing")}>I have a code</Btn>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="m-0">
            {mode === "email"
              ? "If your account is active, check your email. If no code arrives, contact the office."
              : mode === "office"
                ? "Email delivery is off. If your account is active, the owner has been notified. Contact the office to verify your identity and collect your code."
                : ""}{" "}
            Codes expire after 15 minutes.
          </p>
          <DynamicForm
            key="reset"
            defaults={{ email }}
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
          <Btn onClick={() => setMode("")}>Request another code</Btn>
        </div>
      )}
      <div className="section">
        <Link href="/login">Back to sign in</Link>
      </div>
    </section>
  );
}
