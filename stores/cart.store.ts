"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  options?: Record<string, string>;
}

interface CartState {
  carts: Record<string, CartItem[]>;
  getCart: (qrToken: string) => CartItem[];
  setCart: (qrToken: string, items: CartItem[]) => void;
  clearCart: (qrToken: string) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      carts: {},
      getCart: (qrToken) => get().carts[qrToken] ?? [],
      setCart: (qrToken, items) =>
        set((state) => ({ carts: { ...state.carts, [qrToken]: items } })),
      clearCart: (qrToken) =>
        set((state) => {
          const carts = { ...state.carts };
          delete carts[qrToken];
          return { carts };
        }),
    }),
    { name: "easymenu-carts" },
  ),
);
