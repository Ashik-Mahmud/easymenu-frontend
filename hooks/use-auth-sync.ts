"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import type { HotelProfile, SubscriptionSummary, UserProfile } from "@/types/auth.types";

interface AuthContext {
  user?: UserProfile;
  hotel?: HotelProfile | null;
  subscription?: SubscriptionSummary | null;
}

export function useAuthSync() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const user = useAuthStore((state) => state.user);
  const setUserContext = useAuthStore((state) => state.setUserContext);

  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const response = await api.get<AuthContext | UserProfile>("/auth/me");
      const payload = response.data as AuthContext;
      if (!payload.user && !("id" in payload)) {
        throw new Error("The /auth/me response did not include a user profile.");
      }
      return "user" in payload
        ? payload
        : { user: payload as UserProfile };
    },
    enabled: isHydrated && Boolean(accessToken),
    staleTime: 60_000,
    refetchOnWindowFocus: "always",
  });

  const currentSubscriptionQuery = useQuery({
    queryKey: ["subscriptions", "current", user?.hotelId],
    queryFn: async () => {
      const response = await api.get<SubscriptionSummary>("/subscriptions/current");
      return response.data;
    },
    enabled:
      isHydrated &&
      Boolean(accessToken) &&
      Boolean(user?.hotelId) &&
      (user?.role === "OWNER" || user?.role === "MANAGER"),
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (query.data) {
      setUserContext({
        ...query.data,
        subscription: currentSubscriptionQuery.isSuccess
          ? currentSubscriptionQuery.data
          : query.data.subscription,
      });
    } else if (currentSubscriptionQuery.isSuccess) {
      setUserContext({ subscription: currentSubscriptionQuery.data });
    }
  }, [currentSubscriptionQuery.data, currentSubscriptionQuery.isSuccess, query.data, setUserContext]);

  return query;
}
