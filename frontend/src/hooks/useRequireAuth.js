"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export function useRequireAuth(allowedRoles = []) {
  const auth = useAuth();
  const router = useRouter();
  const { user, isLoading, isError } = auth;

  const isAllowed =
    !allowedRoles.length || (user && allowedRoles.includes(user.role));

  useEffect(() => {
    if (!isLoading && user && !isAllowed) {
      router.replace("/unauthorized");
    }
  }, [isLoading, user, isAllowed, router]);

  return {
    ...auth,
    isAllowed,
    isReady: !isLoading && !isError && Boolean(user) && isAllowed,
  };
}
