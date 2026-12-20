"use client";

import { useUpgradeModalStore } from "@/components/guards/upgrade-plan-modal";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { HOTEL_NAV_ITEMS, type NavItem } from "@/config/access-control";
import { getNavItemAccess } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import * as Icons from "lucide-react";
import { Lock, MoreHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const icons: Record<string, Icons.LucideIcon> = {
  "layout-dashboard": Icons.LayoutDashboard,
  "shopping-cart": Icons.ShoppingCart,
  table: Icons.Table2,
  utensils: Icons.Utensils,
};

function activeFor(pathname: string, item: NavItem) {
  return item.href === pathname || Boolean(item.children?.some((child) => child.href === pathname));
}

export function MobileBottomNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const { user, subscription } = useAuthStore();
  const [sheetOpen, setSheetOpen] = useState(false);
  const openUpgrade = useUpgradeModalStore((state) => state.setOpen);
  const items = HOTEL_NAV_ITEMS
    .filter((item) => item.showInMobileBottomNav)
    .filter((item) => getNavItemAccess(item, user?.role, subscription).visible)
    .slice(0, 4);


  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {items.map((item) => {
          const Icon = icons[item.icon] ?? Icons.Circle;
          const access = getNavItemAccess(item, user?.role, subscription);
          const label = t(item.labelKey);
          if (item.href && !access.locked) {
            return (
              <Link
                key={item.id}
                href={item.href ? item.href : item?.children?.[0]?.href ?? "#"}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] text-muted-foreground",
                  activeFor(pathname, item) && "text-primary",
                )}
              >
                <Icon className="size-5" />
                <span className="max-w-full truncate px-1">{label}</span>
              </Link>
            );
          }
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => access.locked ? openUpgrade(true, label) : setSheetOpen(true)}
              className="relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] text-muted-foreground"
            >
              <Icon className="size-5" />
              <span className="max-w-full truncate px-1">{label}</span>
              {access.locked && <Lock className="absolute right-4 top-2 size-3" />}
            </button>
          );
        })}
        <Button
          type="button"
          variant="ghost"
          className="flex h-auto min-h-14 flex-col gap-1 rounded-none px-1 text-[10px] text-muted-foreground"
          onClick={() => setSheetOpen(true)}
        >
          <MoreHorizontal className="size-5" />
          <span>{t("dashboard.more")}</span>
        </Button>
      </nav>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">{t("dashboard.navigation")}</SheetTitle>
          <DashboardSidebar onNavigate={() => setSheetOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
