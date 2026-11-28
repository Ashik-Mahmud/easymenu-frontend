"use client";

import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import type { HotelProfile, Role, SubscriptionSummary, UserProfile } from "@/types/auth.types";

const roles: Role[] = ["SUPER_ADMIN", "OWNER", "MANAGER", "CHEF", "WAITER"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function unwrap(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) return {};
  if ("data" in value && isRecord(value.data)) return value.data;
  return value;
}

function isUserProfile(value: unknown): value is UserProfile {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.phone === "string" &&
    typeof value.role === "string" &&
    roles.includes(value.role as Role)
  );
}

export async function establishSession(responseBody: unknown): Promise<UserProfile> {
  const body = unwrap(responseBody);
  const tokens = isRecord(body.tokens) ? body.tokens : body;
  const accessToken = typeof tokens.accessToken === "string" ? tokens.accessToken : undefined;
  const refreshToken = typeof tokens.refreshToken === "string" ? tokens.refreshToken : undefined;

  if (!accessToken || !refreshToken) {
    throw new Error("Authentication response did not include both tokens.");
  }

  const responseUser = body.user;
  let context: Record<string, unknown>;

  if (isUserProfile(responseUser)) {
    context = body;
  } else {
    useAuthStore.getState().updateTokens(accessToken, refreshToken);
    try {
      const currentUser = await api.get<unknown>("/auth/me");
      context = unwrap(currentUser.data);
    } catch (error) {
      useAuthStore.getState().logout();
      throw error;
    }
  }

  const user = context.user ?? context;
  if (!isUserProfile(user)) {
    useAuthStore.getState().logout();
    throw new Error("Authentication response did not include a valid user profile.");
  }

  useAuthStore.getState().setAuth({
    accessToken,
    refreshToken,
    user,
    hotel: (context.hotel as HotelProfile | null | undefined) ?? null,
    subscription: (context.subscription as SubscriptionSummary | null | undefined) ?? null,
  });
  return user;
}

export function getRoleHome(role: Role) {
  if (role === "SUPER_ADMIN") return "/admin";
  if (role === "CHEF" || role === "WAITER") return "/dashboard/orders";
  return "/dashboard";
}
