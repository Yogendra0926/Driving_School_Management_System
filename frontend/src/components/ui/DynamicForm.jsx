"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { run, errorText } from "@/services/api";
import { label, when } from "@/utils/format";
import { Button, Btn } from "@/components/ui/Button";
import { useAppStore } from "@/lib/store";

function notify(msg) {
  useAppStore.getState().setToast(msg);
  setTimeout(() => {
    if (useAppStore.getState().toast === msg) {
      useAppStore.getState().setToast("");
    }
  }, 3800);
}

export function DynamicForm({
  action,
  fields = [],
  defaults = {},
  done,
  button = "Save",
}) {
  const [error, setError] = useState(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`,
  );

  const defs = fields
    .map((f) => (typeof f === "string" ? f.split(":") : f))
    .map(([name, type = "text", title, help]) => ({
      name: name.replace("?", ""),
      optional: name.endsWith("?"),
      type,
      title: title || label(name.replace("?", "")),
      help,
    }));

  const schema = z.object(
    Object.fromEntries(
      defs.map(({ name, type, optional }) => [
        name,
        type === "checkbox"
          ? z.boolean().optional()
          : optional
            ? z.any()
            : z
                .any()
                .refine(
                  (v) =>
                    v !== undefined &&
                    v !== "" &&
                    v !== null &&
                    (!Array.isArray(v) || v.length > 0),
                  "Required",
                ),
      ]),
    ),
  );

  const {
    handleSubmit,
    register,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  async function submit(values) {
    setError(null);
    const p = { ...defaults, ...values };
    for (const { name, type } of defs) {
      if (Array.isArray(type)) {
        const choice = type.find(
          (x) => String(Array.isArray(x) ? x[0] : x) === String(p[name]),
        );
        p[name] = Array.isArray(choice) ? choice[0] : (choice ?? null);
      }
      if (
        type === "number" &&
        p[name] !== "" &&
        !["amount", "price", "rate", "adjustment"].includes(name)
      ) {
        p[name] = Number(p[name]);
      }
      if (type === "skills") {
        p[name] = String(p[name]).split(",");
      }
    }
    try {
      const res =
        typeof action === "function"
          ? await action(p)
          : await run(action, p, idempotencyKey);
      if (done) done(res);
      else {
        useAppStore.getState().setModal(null);
        notify("Saved successfully");
      }
    } catch (err) {
      setError({
        message: errorText(err),
        alt: err?.response?.data?.detail?.alternatives,
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="form">
      {defs.map(({ name, type, title, optional, help }) => (
        <label key={name}>
          <span>
            {title}
            {optional && type !== "checkbox" ? " · optional" : ""}
          </span>
          {Array.isArray(type) ? (
            <select {...register(name)}>
              <option value="">Select…</option>
              {type.map((x) => (
                <option
                  key={Array.isArray(x) ? x[0] : x}
                  value={Array.isArray(x) ? x[0] : x}
                >
                  {Array.isArray(x) ? x[1] : x}
                </option>
              ))}
            </select>
          ) : type === "skills" ? (
            <select {...register(name)}>
              <option>Car,Scooter</option>
              <option>Car</option>
              <option>Scooter</option>
            </select>
          ) : type === "area" ? (
            <textarea rows={3} {...register(name)} />
          ) : (
            <input
              type={type}
              step={type === "number" ? "any" : undefined}
              autoComplete={
                type === "password"
                  ? button === "Sign in"
                    ? "current-password"
                    : "new-password"
                  : undefined
              }
              {...register(name)}
            />
          )}
          {help && <small>{help}</small>}
          {errors[name] && <small role="alert">Required</small>}
        </label>
      ))}
      {error && (
        <div role="alert" className="space-y-2">
          <div>{error.message}</div>
          {error.alt?.length > 0 && (
            <div className="row">
              {error.alt.map((a) => (
                <Btn
                  key={a}
                  onClick={() => {
                    setValue("start", a);
                    setError(null);
                  }}
                >
                  {when(a)}
                </Btn>
              ))}
            </div>
          )}
        </div>
      )}
      <Button disabled={isSubmitting}>
        {isSubmitting ? "Working…" : button}
      </Button>
    </form>
  );
}
