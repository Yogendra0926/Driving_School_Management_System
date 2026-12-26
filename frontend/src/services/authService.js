import { api } from "@/services/api";

export async function loginUser(credentials) {
  const { data } = await api.post("/auth/login", credentials);
  return data;
}

export async function registerStudent(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function resendRegistrationOtp(payload) {
  const { data } = await api.post("/auth/resend-otp", payload);
  return data;
}

export async function verifyRegistration(payload) {
  const { data } = await api.post("/auth/verify-email", {
    ...payload,
    autoLogin: false,
  });
  return data;
}

export async function logoutUser() {
  const { data } = await api.post("/logout");
  return data;
}

export async function refreshSession() {
  const { data } = await api.post("/refresh");
  return data;
}

export async function requestPasswordReset(payload) {
  const { data } = await api.post("/auth/forgot-password", payload);
  return data;
}

export async function resendResetOtp(payload) {
  const { data } = await api.post("/auth/resend-reset-otp", payload);
  return data;
}

export async function verifyResetOtp(payload) {
  const { data } = await api.post("/auth/verify-reset-otp", payload);
  return data;
}

export async function resetPassword(payload) {
  const { data } = await api.post("/auth/reset-password", payload);
  return data;
}

export async function issueRecoveryCode(userId) {
  const { data } = await api.post(`/recovery-code/${userId}`);
  return data;
}

export async function fetchAppState() {
  const { data } = await api.get("/state");
  return data;
}

export function maskEmailAddress(email = "") {
  const normalized = String(email).trim().toLowerCase();
  if (!normalized.includes("@")) return "***";
  const [local, domain] = normalized.split("@", 2);
  if (local.length <= 2) {
    return `${local[0] || "*"}${"*".repeat(Math.max(1, local.length - 1))}@${domain}`;
  }
  return `${local[0]}${"*".repeat(Math.min(5, local.length - 2))}${local[local.length - 1]}@${domain}`;
}
