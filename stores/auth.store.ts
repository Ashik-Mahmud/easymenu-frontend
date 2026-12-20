"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { HotelProfile, SubscriptionSummary, UserProfile } from "@/types/auth.types";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  hotel: HotelProfile | null;
  subscription: SubscriptionSummary | null;
  isHydrated: boolean;
  setAuth: (payload: {
    accessToken: string;
    refreshToken: string | null;
    user: UserProfile;
    hotel?: HotelProfile | null;
    subscription?: SubscriptionSummary | null;
  }) => void;
  updateTokens: (accessToken: string, refreshToken?: string | null) => void;
  setUserContext: (payload: {
    user?: UserProfile;
    hotel?: HotelProfile | null;
    subscription?: SubscriptionSummary | null;
  }) => void;
  logout: () => void;
  setHydrated: (value: boolean) => void;
}

function setAuthCookie(active: boolean) {
  document.cookie = `easymenu_auth=${active ? "1" : ""}; Path=/; Max-Age=${active ? 60 * 60 * 24 * 7 : 0}; SameSite=Lax`;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      hotel: null,
      subscription: null,
      isHydrated: false,
      setAuth: ({ accessToken, refreshToken, user, hotel, subscription }) => {
        set({ accessToken, refreshToken, user, hotel: hotel ?? null, subscription: subscription ?? null });
        setAuthCookie(true);
      },
      updateTokens: (accessToken, refreshToken) =>
        set((state) => ({
          accessToken,
          refreshToken: refreshToken === undefined ? state.refreshToken : refreshToken,
        })),
      setUserContext: ({ user, hotel, subscription }) =>
        set((state) => ({
          user: user ?? state.user,
          hotel: hotel === undefined ? state.hotel : hotel,
          subscription: subscription === undefined ? state.subscription : subscription,
        })),
      logout: () => {
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          hotel: null,
          subscription: null,
        });
        setAuthCookie(false);
      },
      setHydrated: (isHydrated) => set({ isHydrated }),
    }),
    {
      name: "easymenu-auth",
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        hotel: state.hotel,
        subscription: state.subscription,
      }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
