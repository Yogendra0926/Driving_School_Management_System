"use client";

import { AlertCircle, Loader2, Inbox } from "lucide-react";
import { Btn } from "@/components/ui/Button";

export function LoadingState({ message = "Loading FirstGear…" }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-[var(--blue)]" />
      <p className="m-0 text-sm font-medium text-[var(--muted)]">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = "Unable to connect",
  message = "The FirstGear backend service is currently unavailable. Please retry once the server is running.",
  onRetry,
}) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-2xl border border-red-200/70 bg-[var(--paper)] p-8 text-center dark:border-red-900/50">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
        <AlertCircle className="h-6 w-6" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="text-base font-semibold text-[var(--ink)]">{title}</h3>
        <p className="m-0 text-sm text-[var(--muted)]">{message}</p>
      </div>
      {onRetry && <Btn onClick={onRetry}>Retry connection</Btn>}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[var(--line)] bg-[var(--paper)] p-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--blue)]">
        <Inbox className="h-5 w-5" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-[var(--ink)]">{title}</h3>
        {message && <p className="m-0 mt-1 text-xs text-[var(--muted)]">{message}</p>}
      </div>
      {action}
    </div>
  );
}
