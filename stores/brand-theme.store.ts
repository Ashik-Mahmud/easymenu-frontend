"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Brand = "orange" | "emerald" | "indigo" | "rose" | "amber" | "slate";

interface BrandThemeState {
  brand: Brand;
  setBrand: (brand: Brand) => void;
}

export const useBrandThemeStore = create<BrandThemeState>()(
  persist(
    (set) => ({
      brand: "orange",
      setBrand: (brand) => set({ brand }),
    }),
    { name: "easymenu-brand-theme" },
  ),
);
