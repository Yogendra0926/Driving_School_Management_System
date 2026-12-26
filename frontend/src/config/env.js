export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "/api"
).replace(/\/$/, "");

export function getWebSocketUrl() {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL;
  }
  if (typeof window === "undefined") return "";
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  if (API_BASE_URL.startsWith("http://") || API_BASE_URL.startsWith("https://")) {
    const wsBase = API_BASE_URL.replace(/^http/, "ws");
    return `${wsBase}/ws`;
  }
  return `${protocol}//${window.location.host}${API_BASE_URL}/ws`;
}

export const APP_NAME = "FirstGear";
export const BRAND_NAME = "Drivora";
export const SCHOOL_LOCATION = "Pune, India";
