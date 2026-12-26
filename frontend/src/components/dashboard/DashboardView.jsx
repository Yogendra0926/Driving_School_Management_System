"use client";

import { useAuth } from "@/context/AuthContext";
import { Workspace } from "@/components/dashboard/Workspace";
import { LoadingState, ErrorState } from "@/components/ui/EmptyState";

export function DashboardView({ page = "Overview" }) {
  const { data, isLoading, isError, refetch } = useAuth();

  if (isLoading) {
    return <LoadingState message="Loading FirstGear workspace…" />;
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
  return <Workspace key={page} d={data} page={page} />;
}
