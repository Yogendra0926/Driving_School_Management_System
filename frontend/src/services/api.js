import axios from "axios";
import { API_BASE_URL } from "@/config/env";
import { PROTECTED_ROUTE_PREFIXES } from "@/config/navigation";
import { queryClient } from "@/lib/queryClient";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 35000,
  withCredentials: true,
});

let renewing = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const cfg = error.config || {};
    if (
      error.response?.status === 401 &&
      !cfg.tried &&
      ![
        "/login",
        "/refresh",
        "/register",
        "/register/verify",
        "/register/resend-otp",
        "/forgot-password",
        "/verify-reset-otp",
        "/resend-reset-otp",
        "/reset-password",
        "/auth/login",
        "/auth/register",
        "/auth/verify-email",
        "/auth/resend-otp",
        "/auth/forgot-password",
        "/auth/verify-reset-otp",
        "/auth/resend-reset-otp",
        "/auth/reset-password",
      ].includes(cfg.url)
    ) {
      cfg.tried = true;
      try {
        await (renewing ??= api.post("/refresh").finally(() => {
          renewing = null;
        }));
        return api(cfg);
      } catch {
        if (typeof window !== "undefined") {
          const onProtected = PROTECTED_ROUTE_PREFIXES.some((prefix) =>
            window.location.pathname.startsWith(prefix),
          );
          if (onProtected) {
            window.location.replace("/login" + window.location.search);
          }
        }
      }
    }
    throw error;
  },
);

export function errorText(e) {
  const d = e?.response?.data?.detail;
  return (
    d?.reason ||
    (Array.isArray(d) ? `${d[0]?.loc?.at(-1)} · ${d[0]?.msg}` : null) ||
    (!e?.isAxiosError && e?.message) ||
    (typeof d === "string"
      ? d
      : e?.response
        ? "Check your entries and try again."
        : "Connection unavailable. Please retry.")
  );
}

export async function run(action, payload = {}, key) {
  const idempotencyKey =
    key ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`);

  // Optimistic update for marking notifications as read
  if (action === "read") {
    queryClient.setQueryData(["state"], (prev) =>
      prev && Array.isArray(prev.notices)
        ? { ...prev, notices: prev.notices.map((n) => ({ ...n, seen: true })) }
        : prev,
    );
  }

  const { data } = await api.post(`/action/${action}`, payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });

  if (action !== "read") {
    queryClient.invalidateQueries({ queryKey: ["state"] });
  }
  if (
    ["book", "reschedule", "lesson", "breakdown", "absence", "wait", "repeat", "trial", "handover"].includes(
      action,
    )
  ) {
    queryClient.invalidateQueries({ queryKey: ["availability"] });
    queryClient.invalidateQueries({ queryKey: ["my-lessons"] });
  }
  if (payload?.student) {
    queryClient.invalidateQueries({
      queryKey: ["student-profile", Number(payload.student)],
    });
  }
  if (["transaction", "enroll", "course", "fine", "refund"].includes(action)) {
    queryClient.invalidateQueries({ queryKey: ["metrics"] });
  }
  if (["settings", "course", "user"].includes(action)) {
    queryClient.invalidateQueries({ queryKey: ["school"] });
  }
  return data;
}
