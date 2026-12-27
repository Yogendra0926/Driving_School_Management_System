"use client";

import { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAppState, logoutUser } from "@/services/authService";
import { queryClient } from "@/lib/queryClient";
import { getWebSocketUrl } from "@/config/env";
import { ROLE_NAV_PATHS } from "@/config/navigation";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [live, setLive] = useState(false);
  const debounceRef = useRef(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["state"],
    queryFn: fetchAppState,
    staleTime: 60 * 1000,
    refetchInterval: live ? false : 60000,
  });

  useEffect(() => {
    if (!data) return;
    let stop = false;
    let ws = null;
    let timer = null;
    let attempts = 0;

    function connect() {
      const wsUrl = getWebSocketUrl();
      if (!wsUrl) return;
      try {
        ws = new WebSocket(wsUrl);
        ws.onopen = () => {
          attempts = 0;
        };
        ws.onmessage = (evt) => {
          setLive(true);
          let payload = null;
          try {
            payload = JSON.parse(evt.data || "{}");
            if (payload?.event === "ws.connected") {
              return;
            }
          } catch {}
          // Coalesce rapid WebSocket events into a single targeted invalidation
          if (debounceRef.current) clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => {
            queryClient.invalidateQueries({ queryKey: ["state"] });
            const topics = payload?.topics || [];
            if (
              topics.some((t) =>
                ["payment.received", "lesson.completed", "booking.created"].includes(t),
              )
            ) {
              queryClient.invalidateQueries({ queryKey: ["metrics"] });
              queryClient.invalidateQueries({ queryKey: ["student-profile"] });
            }
          }, 250);
        };
        ws.onerror = () => {
          try {
            ws?.close();
          } catch {}
        };
        ws.onclose = () => {
          if (!stop) {
            setLive(false);
            attempts += 1;
            const delay = Math.min(30000, 3000 * Math.pow(1.5, Math.min(attempts, 5)));
            timer = setTimeout(connect, delay);
          }
        };
      } catch {
        setLive(false);
      }
    }

    connect();
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      try {
        ws?.close();
      } catch {}
    };
  }, [Boolean(data)]);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {}
    queryClient.clear();
    if (typeof window !== "undefined") {
      window.location.replace("/login");
    }
  }, []);

  const user = data?.me || null;
  const nav = useMemo(
    () =>
      user
        ? (ROLE_NAV_PATHS[user.role] || []).filter(
            (item) => item !== "Demo Center" || data?.demo,
          )
        : [],
    [user, data?.demo],
  );

  const value = useMemo(
    () => ({
      data,
      user,
      nav,
      live,
      isLoading,
      isError,
      error,
      refetch,
      logout,
    }),
    [data, user, nav, live, isLoading, isError, error, refetch, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
