"use client";

import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FeatureKey, LockedBehavior } from "@/config/access-control";
import { useAuthStore } from "@/stores/auth.store";
import { hasFeatureAccess } from "@/lib/permissions";
import { useUpgradeModalStore } from "./upgrade-plan-modal";

export function FeatureGate({
  feature,
  behavior = "lock",
  children,
}: {
  feature: FeatureKey;
  behavior?: LockedBehavior;
  children: ReactNode;
}) {
  const subscription = useAuthStore((state) => state.subscription);
  const t = useTranslations("guards");
  const featureT = useTranslations("features");
  const setUpgradeOpen = useUpgradeModalStore((state) => state.setOpen);
  if (hasFeatureAccess(subscription, feature)) return children;
  if (behavior === "hide") return null;

  return (
    <button
      type="button"
      className="relative inline-flex"
      onClick={() => setUpgradeOpen(true, featureT(feature))}
      aria-label={t("lockedFeature", { feature: featureT(feature) })}
    >
      <span className="pointer-events-none opacity-50">{children}</span>
      <Lock className="absolute right-1 top-1 size-3 text-primary" />
    </button>
  );
}
