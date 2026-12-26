import { api } from "@/services/api";

export async function loginUser(credentials) {
  const { data } = await api.post("/login", credentials);
  return data;
}

export async function registerStudent(payload) {
  const { data } = await api.post("/register", payload);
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
  const { data } = await api.post("/forgot-password", payload);
  return data;
}

export async function resetPassword(payload) {
  const { data } = await api.post("/reset-password", payload);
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
