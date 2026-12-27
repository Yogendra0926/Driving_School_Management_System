"use client";

import { useAuth } from "@/context/AuthContext";
import { Workspace } from "@/components/dashboard/Workspace";
import { ErrorState } from "@/components/ui/EmptyState";

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading workspace">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-[var(--line)]" />
          <div className="h-7 w-48 rounded bg-[var(--line)]" />
        </div>
        <div className="h-10 w-32 rounded-xl bg-[var(--line)]" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="panel h-24 bg-[var(--paper)]" />
        ))}
      </div>
      <div className="panel h-64 bg-[var(--paper)]" />
    </div>
  );
}

export function DashboardView({ page = "Dashboard" }) {
  const { data, isLoading, isError, refetch } = useAuth();

  if (isLoading) {
    return <DashboardSkeleton />;
  }
  if (isError || !data) {
    return (
      <ErrorState
        title="Connection failed"
        message="Unable to load workspace data from the backend server."
        onRetry={refetch}
      />
    );
  }
  return <Workspace d={data} page={page} />;
}
