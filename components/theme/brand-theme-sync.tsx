"use client";

import { useEffect } from "react";
import { useBrandThemeStore } from "@/stores/brand-theme.store";

export function BrandThemeSync() {
  const brand = useBrandThemeStore((state) => state.brand);

  useEffect(() => {
    document.documentElement.setAttribute("data-brand", brand);
  }, [brand]);

  return null;
}
