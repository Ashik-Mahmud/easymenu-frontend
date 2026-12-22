"use client";

import { RouteGuard } from "@/components/guards/route-guard";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ADMIN_NAV_ITEMS } from "@/config/access-control";
import { useAuthSync } from "@/hooks/use-auth-sync";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { useBrandThemeStore, type Brand } from "@/stores/brand-theme.store";
import * as Icons from "lucide-react";
import { BadgeDollarSign, Building, ChartNoAxesColumn, History, LayoutDashboard, Menu, MessageSquare, Palette } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

const iconMap: Record<string, Icons.LucideIcon> = {
  "layout-dashboard": LayoutDashboard,
  building: Building,
  "badge-dollar-sign": BadgeDollarSign,
  palette: Palette,
  history: History,
  MessageSquare,
};

const brandColors: Array<{ name: Brand; color: string }> = [
  { name: "orange", color: "#EA580C" },
  { name: "emerald", color: "#059669" },
  { name: "indigo", color: "#4F46E5" },
  { name: "rose", color: "#E11D48" },
  { name: "amber", color: "#D97706" },
  { name: "slate", color: "#334155" },
];

function AdminNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <nav className="space-y-1 p-3">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = iconMap[item.icon] ?? ChartNoAxesColumn;
        const active = pathname === item.href || Boolean(item.href && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.id}
            href={item.href ?? "/admin"}
            onClick={onNavigate}
            className={cn(
              "flex h-10 items-center gap-3 rounded-md px-3 text-sm hover:bg-accent",
              active && "bg-accent font-medium text-accent-foreground",
            )}
          >
            <Icon className="size-4" />
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}

export function BrandPicker() {
  const t = useTranslations("theme");
  const brand = useBrandThemeStore((state) => state.brand);
  const setBrand = useBrandThemeStore((state) => state.setBrand);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={
        <Button type="button" variant="ghost" size="icon" aria-label={t("brandColor")} title={t("brandColor")}>
          <Palette className="size-4" />
        </Button>
      } />
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("brandColor")}</DropdownMenuLabel>
        </DropdownMenuGroup>
        {brandColors.map((preset) => (
          <DropdownMenuItem key={preset.name} onClick={() => setBrand(preset.name)}>
            <span className="size-3 rounded-full" style={{ backgroundColor: preset.color }} />
            <span className="capitalize">{t(`brands.${preset.name}`)}</span>
            {brand === preset.name && <span className="ml-auto">✓</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  useAuthSync();
  const t = useTranslations("dashboard");
  const adminT = useTranslations("admin");
  const name = useAuthStore((state) => state.user?.name);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <RouteGuard>
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r bg-card md:block">
          <div className="flex h-16 items-center gap-2 border-b px-4 font-semibold">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm text-primary-foreground">EM</span>
            EasyMenu <span className="text-muted-foreground">{adminT("adminLabel")}</span>
          </div>
          <AdminNavigation />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 items-center justify-between border-b px-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger render={
                  <Button type="button" variant="ghost" size="icon" className="md:hidden" aria-label={t("openMenu")}>
                    <Menu className="size-5" />
                  </Button>
                } />
                <SheetContent side="left" className="w-72 p-0">
                  <SheetTitle className="border-b p-4">{adminT("adminLabel")}</SheetTitle>
                  <AdminNavigation onNavigate={() => setMenuOpen(false)} />
                </SheetContent>
              </Sheet>
              <p className="truncate text-sm font-medium">{adminT("welcome", { name: name ?? "" })}</p>
            </div>
            <div className="flex items-center gap-0.5 sm:gap-1">
              <BrandPicker />
              <LanguageToggle />
              <ThemeToggle />
              <UserMenu />
            </div>
          </header>
          <main className="flex-1 px-4 py-5 sm:px-6">{children}</main>
        </div>
      </div>
    </RouteGuard>
  );
}
