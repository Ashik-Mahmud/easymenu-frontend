"use client";

import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import type { SmsBalanceResponse } from "@/types/sms.types";
import { useQuery, type QueryClient } from "@tanstack/react-query";

export const smsBalanceQueryKey = ["sms", "balance"] as const;

export function useSmsBalance() {
  const { isHydrated, accessToken, user } = useAuthStore();
  const canViewBalance = user?.role === "OWNER" || user?.role === "MANAGER";

  return useQuery({
    queryKey: smsBalanceQueryKey,
    enabled: isHydrated && Boolean(accessToken) && canViewBalance,
    queryFn: async () => (await api.get<SmsBalanceResponse>("/sms/balance")).data,
  });
}

export function invalidateSmsBalance(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: smsBalanceQueryKey });
}
