"use client";

import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { isDashboardSoundMuted, setDashboardSoundMuted } from "@/lib/sound";
import { useAuthStore } from "@/stores/auth.store";
import { useQuery } from "@tanstack/react-query";
import { Bell, BellRing, ClipboardList, Menu, Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

export function DashboardHeader() {
  const t = useTranslations("dashboard");
  const hotel = useAuthStore((state) => state.hotel);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [menuOpen, setMenuOpen] = useState(false);
  const [muted, setMuted] = useState(() => isDashboardSoundMuted());

  const notifications = useQuery({
    queryKey: ["dashboard-notifications"],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const [ordersResponse, requestsResponse] = await Promise.all([
        api.get<unknown>("/orders"),
        api.get<unknown>("/orders/service-requests"),
      ]);
      const orderPayload = ordersResponse.data as
        | unknown[]
        | { items?: unknown[] };
      const requestPayload = requestsResponse.data as
        | unknown[]
        | { items?: unknown[] };
      const orders = Array.isArray(orderPayload) ? orderPayload : orderPayload.items ?? [];
      const requests = Array.isArray(requestPayload) ? requestPayload : requestPayload.items ?? [];
      return {
        pendingOrders: (orders as Array<{ status?: string }>).filter((order) => order.status === "PENDING").length,
        unresolvedRequests: (requests as Array<{ status?: string; resolvedAt?: string | null }>).filter(
          (request) => request.status === "PENDING" || (!request.status && !request.resolvedAt),
        ).length,
      };
    },
  });
  const unreadCount =
    (notifications.data?.pendingOrders ?? 0) +
    (notifications.data?.unresolvedRequests ?? 0);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setDashboardSoundMuted(next);
  };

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
        <Link href="/dashboard/settings" className="hidden items-center gap-2 md:flex">
          {hotel?.logoUrl ? <img src={hotel?.logoUrl} alt="EasyMenu" width={32} height={32} className="hidden md:block rounded-md" /> : null}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold sm:text-base">{hotel?.name ?? t("hotelDashboard")}</p>
            {hotel?.slogan && <p className="hidden truncate text-xs text-muted-foreground sm:block">{hotel.slogan}</p>}
          </div>
        </Link>
      </div>
      <div className="flex items-center gap-0.5 sm:gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button type="button" variant="ghost" size="icon" className="relative" aria-label={t("notifications")}>
                <Bell className="size-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-destructive text-[9px] leading-none font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t("notifications")}</DropdownMenuLabel>
              <DropdownMenuItem render={<Link href="/dashboard/orders" />}>
                <ClipboardList />
                {t("activeNotifications", { count: notifications.data?.pendingOrders ?? 0 })}
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/dashboard/service-requests" />}>
                <BellRing />
                {t("serviceNotifications", { count: notifications.data?.unresolvedRequests ?? 0 })}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={toggleMute}>
              {muted ? <VolumeX /> : <Volume2 />}
              {muted ? t("soundUnmute") : t("soundMute")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <LanguageToggle />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
