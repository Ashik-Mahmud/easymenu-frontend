"use client";

import { useState } from "react";
import { Menu, Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";

export function DashboardHeader() {
  const t = useTranslations("dashboard");
  const hotel = useAuthStore((state) => state.hotel);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="flex h-16 items-center justify-between border-b bg-background px-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger render={
            <Button className="md:hidden" variant="ghost" size="icon" aria-label={t("openMenu")}>
              <Menu className="size-5" />
            </Button>
          } />
          <SheetContent side="left" className="w-72 p-0">
            <SheetTitle className="sr-only">{t("navigation")}</SheetTitle>
            <DashboardSidebar onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold sm:text-base">{hotel?.name ?? t("hotelDashboard")}</p>
          {hotel?.slogan && <p className="hidden truncate text-xs text-muted-foreground sm:block">{hotel.slogan}</p>}
        </div>
      </div>
      <div className="flex items-center gap-0.5 sm:gap-1">
        <Button type="button" variant="ghost" size="icon" aria-label={t("notifications")} title={t("comingSoon")}>
          <Bell className="size-4" />
        </Button>
        <LanguageToggle />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
