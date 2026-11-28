"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/stores/auth.store";
import { HOTEL_NAV_ITEMS, ADMIN_NAV_ITEMS, type NavItem } from "@/config/access-control";
import { hasFeatureAccess, isSubscriptionExpired } from "@/lib/permissions";
import { Skeleton } from "@/components/ui/skeleton";

function findNavItem(pathname: string): NavItem | undefined {
  for (const item of [...HOTEL_NAV_ITEMS, ...ADMIN_NAV_ITEMS]) {
    if (item.href === pathname) return item;
    const child = item.children?.find((entry) => entry.href === pathname);
    if (child) return child;
  }
  return undefined;
}

export function UpgradePlanWall() {
  const t = useTranslations("guards");
  return (
    <div className="grid min-h-[60vh] place-items-center p-6">
      <div className="max-w-md text-center">
        <Lock className="mx-auto mb-4 size-10 text-primary" />
        <h1 className="text-2xl font-bold">{t("featureLocked")}</h1>
        <p className="mt-2 text-muted-foreground">{t("upgradeToAccess")}</p>
      </div>
    </div>
  );
}

export function RouteGuard({ children }: { children: ReactNode }) {
  const t = useTranslations("guards");
  const router = useRouter();
  const pathname = usePathname();
  const { user, subscription, isHydrated } = useAuthStore();
  const navItem = findNavItem(pathname);
  const roleAllowed = !navItem || Boolean(user && navItem.roles.includes(user.role));
  const subscriptionExpired =
    isSubscriptionExpired(subscription) && pathname !== "/dashboard/subscription";

  useEffect(() => {
    if (!isHydrated) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (subscriptionExpired) {
      router.replace("/dashboard/subscription");
      return;
    }
    if (navItem && !navItem.roles.includes(user.role)) {
      if (user.role === "SUPER_ADMIN") router.replace("/admin");
      else if (["OWNER", "MANAGER"].includes(user.role)) router.replace("/dashboard");
      else router.replace("/dashboard/orders");
    }
  }, [isHydrated, navItem, pathname, router, subscriptionExpired, user]);

  if (!isHydrated || !user || subscriptionExpired || !roleAllowed) {
    return (
      <main
        className="grid min-h-[60vh] place-items-center p-6"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="w-full max-w-sm space-y-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <p className="pt-1 text-center text-sm text-muted-foreground">{t("loading")}</p>
        </div>
      </main>
    );
  }

  if (navItem?.requiredFeature && !hasFeatureAccess(subscription, navItem.requiredFeature)) {
    return <UpgradePlanWall />;
  }
  return children;
}
