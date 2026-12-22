import { ADMIN_NAV_ITEMS, HOTEL_NAV_ITEMS, type NavItem } from "@/config/access-control";
import type { SubscriptionSummary, UserProfile } from "@/types/auth.types";
import type { FeatureKey } from "@/config/access-control";

export function isSubscriptionExpired(subscription: SubscriptionSummary | null): boolean {
  if (!subscription) return false;
  if (["EXPIRED", "CANCELLED"].includes(subscription.status)) return true;
  return new Date(subscription.endDate).getTime() < Date.now();
}

export function hasFeatureAccess(
  subscription: SubscriptionSummary | null,
  featureKey: FeatureKey,
): boolean {
  if (featureKey === "analytics") {
    return Boolean(subscription?.plan?.hasAnalytics ?? subscription?.hasAnalytics);
  }
  if (featureKey === "inventory") {
    return Boolean(subscription?.plan?.hasInventory);
  }
  const planFeature = subscription?.plan?.features?.[featureKey];
  const futureFeature = subscription?.futureFeatures?.[featureKey];
  if (planFeature !== undefined) return planFeature;
  if (futureFeature !== undefined) return futureFeature;
  return true;
}

export function getNavItemAccess(
  item: NavItem,
  userRole: UserProfile["role"] | undefined,
  subscription: SubscriptionSummary | null,
) {
  if (!userRole || !item.roles.includes(userRole)) {
    return { visible: false, locked: false } as const;
  }
  if (item.requiredFeature && !hasFeatureAccess(subscription, item.requiredFeature)) {
    const behavior = item.lockedBehavior ?? "lock";
    if (behavior === "hide") return { visible: false, locked: true, reason: "feature" as const };
    return { visible: true, locked: true, reason: "feature" as const };
  }
  if (isSubscriptionExpired(subscription) && item.href !== "/dashboard/subscription") {
    return { visible: true, locked: true, reason: "expired" as const };
  }
  return { visible: true, locked: false } as const;
}

export function canAccessRoute(
  pathname: string,
  user: UserProfile | null,
  subscription: SubscriptionSummary | null,
) {
  const items = user?.role === "SUPER_ADMIN" ? ADMIN_NAV_ITEMS : HOTEL_NAV_ITEMS;
  for (const item of items) {
    if (item.href && pathname === item.href) {
      return getNavItemAccess(item, user?.role, subscription).locked === false;
    }
    for (const child of item.children ?? []) {
      if (child.href && pathname === child.href) {
        return getNavItemAccess(child, user?.role, subscription).locked === false;
      }
    }
  }
  return true;
}
