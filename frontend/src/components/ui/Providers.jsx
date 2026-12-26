"use client";

import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useAppStore } from "@/lib/store";
import { Dialog } from "@/components/ui/Dialog";

export function Providers({ children }) {
  const hydrateTheme = useAppStore((s) => s.hydrateTheme);

  useEffect(() => {
    hydrateTheme();
    if (
      process.env.NODE_ENV === "production" &&
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [hydrateTheme]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Dialog />
    </QueryClientProvider>
  );
}
