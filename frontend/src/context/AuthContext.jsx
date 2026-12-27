"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAppState, logoutUser } from "@/services/authService";
import { queryClient } from "@/lib/queryClient";
import { getWebSocketUrl } from "@/config/env";
import { ROLE_NAV_PATHS } from "@/config/navigation";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [live, setLive] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["state"],
    queryFn: fetchAppState,
    staleTime: 30 * 1000,
    refetchInterval: live ? 120000 : 30000,
  });

  useEffect(() => {
    if (!data) return;
    let stop = false;
    let ws = null;
    let timer = null;

    function connect() {
      const wsUrl = getWebSocketUrl();
      if (!wsUrl) return;
      try {
        ws = new WebSocket(wsUrl);
        ws.onmessage = (evt) => {
          setLive(true);
          try {
            const payload = JSON.parse(evt.data || "{}");
            if (payload?.event === "ws.connected") {
              return;
            }
          } catch {}
          queryClient.invalidateQueries({ queryKey: ["state"] });
          queryClient.invalidateQueries({ queryKey: ["metrics"] });
          queryClient.invalidateQueries({ queryKey: ["student-profile"] });
        };
        ws.onerror = () => {
          try {
            ws?.close();
          } catch {}
        };
        ws.onclose = () => {
          if (!stop) {
            setLive(false);
            timer = setTimeout(connect, 4500);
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
  const nav = user
    ? (ROLE_NAV_PATHS[user.role] || []).filter(
        (item) => item !== "Demo Center" || data?.demo,
      )
    : [];

  return (
    <AuthContext.Provider
      value={{
        data,
        user,
        nav,
        live,
        isLoading,
        isError,
        error,
        refetch,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
