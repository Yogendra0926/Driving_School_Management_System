"use client";

import { useRequireAuth } from "@/hooks/useRequireAuth";
import { LoadingState, ErrorState } from "@/components/ui/EmptyState";

export function RoleGuard({ allowedRoles = [], children }) {
  const { isLoading, isError, refetch, isAllowed, user } =
    useRequireAuth(allowedRoles);

  if (isLoading) {
    return <LoadingState message="Checking access permissions…" />;
  }
  if (isError) {
    return (
      <ErrorState
        title="Connection failed"
        message="Unable to verify your session with the backend server."
        onRetry={refetch}
      />
    );
  }
  if (!user || !isAllowed) {
    return <LoadingState message="Redirecting…" />;
  }
  return children;
}
