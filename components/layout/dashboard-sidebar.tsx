"use client";

import { useUpgradeModalStore } from "@/components/guards/upgrade-plan-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { HOTEL_NAV_ITEMS, type NavItem } from "@/config/access-control";
import { getNavItemAccess } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useSmsBalance } from "@/hooks/use-sms-balance";
import { useAuthStore } from "@/stores/auth.store";
import * as Icons from "lucide-react";
import { ChevronDown, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

const iconMap: Record<string, Icons.LucideIcon> = {
  "layout-dashboard": Icons.LayoutDashboard,
  "shopping-cart": Icons.ShoppingCart,
  bell: Icons.Bell,
  "credit-card": Icons.CreditCard,
  "concierge-bell": Icons.BellRing,
  table: Icons.Table2,
  utensils: Icons.Utensils,
  tags: Icons.Tags,
  list: Icons.List,
  calculator: Icons.Calculator,
  receipt: Icons.Receipt,
  "chart-no-axes-combined": Icons.ChartNoAxesCombined,
  users: Icons.Users,
  "user-round": Icons.UserRound,
  "calendar-check": Icons.CalendarCheck,
  banknote: Icons.Banknote,
  "chart-column": Icons.ChartColumn,
  history: Icons.History,
  "badge-dollar-sign": Icons.BadgeDollarSign,
  MessageSquare: Icons.MessageSquare,
  settings: Icons.Settings,
  star: Icons.Star,
  boxes: Icons.Boxes,
};

function NavIcon({ name }: { name: string }) {
  const Icon = iconMap[name] ?? Icons.Circle;
  return <Icon className="size-4 shrink-0" />;
}

function isActive(pathname: string, href?: string) {
  return Boolean(href && (pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`))));
}

function SidebarItem({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const t = useTranslations();
  const { user, subscription } = useAuthStore();
  const openUpgrade = useUpgradeModalStore((state) => state.setOpen);
  const [manuallyOpen, setManuallyOpen] = useState(false);
  const childRouteActive = Boolean(item.children?.some((child) => isActive(pathname, child.href)));
  const open = childRouteActive || manuallyOpen;
  const access = getNavItemAccess(item, user?.role, subscription);
  const visibleChildren = useMemo(
    () => item.children?.filter((child) => getNavItemAccess(child, user?.role, subscription).visible) ?? [],
    [item.children, subscription, user?.role],
  );
  const active = isActive(pathname, item.href) || Boolean(item.children?.some((child) => isActive(pathname, child.href)));
  const Icon = iconMap[item.icon] ?? Icons.Circle;

  if (!access.visible) return null;
  const locked = access.locked;
  const label = t(item.labelKey);
  const onLockedClick = () => openUpgrade(true, label);

  if (item.children?.length) {
    return (
      <Collapsible open={open} onOpenChange={setManuallyOpen}>
        <CollapsibleTrigger render={
          <Button
            type="button"
            variant="ghost"
            className={cn(
              "w-full justify-start gap-3 font-normal",
              collapsed && "justify-center px-2",
              active && "bg-accent text-accent-foreground",
              locked && "text-muted-foreground",
            )}
            title={collapsed ? label : undefined}
            onClick={(event) => {
              if (locked) {
                event.preventDefault();
                onLockedClick();
              }
            }}
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && <span className="flex-1 truncate text-left">{label}</span>}
            {locked ? (
              <Lock className="size-3.5" />
            ) : !collapsed ? (
              <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
            ) : null}
          </Button>
        } />
        {visibleChildren.length > 0 && !locked && (
          <CollapsibleContent className="ml-4 border-l pl-3 pt-1">
            <div className="space-y-1">
              {visibleChildren.map((child) => (
                <SidebarLeaf key={child.id} item={child} onNavigate={onNavigate} />
              ))}
            </div>
          </CollapsibleContent>
        )}
      </Collapsible>
    );
  }

  if (!item.href) return null;
  if (locked) {
    return (
      <Button
        type="button"
        variant="ghost"
        className={cn("w-full justify-start gap-3 font-normal text-muted-foreground", collapsed && "justify-center px-2")}
        title={collapsed ? label : undefined}
        onClick={onLockedClick}
      >
        <Icon className="size-4 shrink-0" />
        {!collapsed && <span className="flex-1 truncate text-left">{label}</span>}
        <Lock className="size-3.5" />
      </Button>
    );
  }
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={cn(
        "flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
        collapsed && "justify-center px-2",
        active && "bg-accent font-medium text-accent-foreground",
      )}
    >
      <NavIcon name={item.icon} />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}

function SidebarLeaf({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useTranslations();
  const { user, subscription } = useAuthStore();
  const openUpgrade = useUpgradeModalStore((state) => state.setOpen);
  const access = getNavItemAccess(item, user?.role, subscription);
  if (!access.visible || !item.href) return null;

  if (access.locked) {
    return (
      <button
        type="button"
        className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm text-muted-foreground hover:bg-accent"
        onClick={() => openUpgrade(true, t(item.labelKey))}
      >
        <NavIcon name={item.icon} />
        <span className="flex-1 truncate">{t(item.labelKey)}</span>
        <Lock className="size-3.5" />
      </button>
    );
  }
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex h-9 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground",
        isActive(pathname, item.href) && "bg-accent font-medium text-accent-foreground",
      )}
    >
      <NavIcon name={item.icon} />
      <span className="truncate">{t(item.labelKey)}</span>
    </Link>
  );
}

export function DashboardSidebar({
  compact = false,
  onNavigate,
  showCollapseButton = false,
  onToggleCompact,
}: {
  compact?: boolean;
  onNavigate?: () => void;
  showCollapseButton?: boolean;
  onToggleCompact?: () => void;
}) {
  const t = useTranslations();
  const { user, hotel, subscription } = useAuthStore();
  const smsBalance = useSmsBalance();
  const smsBalanceLabel = smsBalance.isPending
    ? t("sms.creditsLoading")
    : smsBalance.isError
      ? t("sms.creditsUnavailable")
      : t("sms.creditsAvailable", { count: smsBalance.data?.smsCredits ?? 0 });
  const [remainingDays, setRemainingDays] = useState<number | null>(null);
  const isTrial = subscription?.status === "TRIALING";

  useEffect(() => {
    const endDateValue = subscription?.endDate;
    const timer = window.setTimeout(() => {
      setRemainingDays(
        endDateValue
          ? Math.max(0, Math.ceil((new Date(endDateValue).getTime() - Date.now()) / 86_400_000))
          : null,
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [subscription?.endDate]);

  return (
    <aside className={cn("flex h-full min-h-0 flex-col border-r bg-card transition-[width] duration-200", compact ? "w-18" : "w-64")}>
      <div className={cn("flex h-16 items-center border-b px-4", compact && "justify-center px-2")}>
        <Link href="/dashboard" onClick={onNavigate} className="flex min-w-0 items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">EM</span>
          {!compact && (
            <span className="truncate font-semibold text-lg">
              {/* {hotel?.name ?? user?.name ?? "EasyMenu"} */}
              Easy Menu
            </span>
          )}
          
        </Link>
      </div>
      <nav className="sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3">
        {HOTEL_NAV_ITEMS.map((item) => (
          <SidebarItem key={item.id} item={item} collapsed={compact} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="space-y-2 border-t p-3">
        {(user?.role === "OWNER" || user?.role === "MANAGER") && (
          <Link
            href="/dashboard/sms"
            onClick={onNavigate}
            title={compact ? smsBalanceLabel : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium tabular-nums",
              smsBalance.data && smsBalance.data.smsCredits < 1
                ? "bg-amber-500/10 text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200"
                : "bg-muted text-muted-foreground hover:text-foreground",
              compact && "justify-center px-1",
            )}
          >
            <Icons.MessageSquare className="size-3.5 shrink-0" />
            {!compact && (
              <span className="truncate">{smsBalanceLabel}</span>
            )}
          </Link>
        )}
        {subscription && (
          <Link
            href="/dashboard/subscription"
            onClick={onNavigate}
            className={cn("block rounded-lg bg-muted px-3 py-2 text-xs", compact && "px-1 text-center")}
            title={compact ? t(isTrial ? "dashboard.trialDays" : "dashboard.subscriptionStatus", { days: remainingDays ?? 0 }) : undefined}
          >
            {compact ? (
              <Badge variant={isTrial ? "secondary" : "outline"}>{remainingDays ?? "—"}</Badge>
            ) : (
              <>
                <span className="block font-medium">
                  {isTrial
                    ? t("dashboard.trialDays", { days: remainingDays ?? 0 })
                      : t("dashboard.subscriptionStatus", {
                          status: t(`subscriptionPage.status.${subscription.status}`),
                        })}
                </span>
                <span className="text-muted-foreground">{t("common.upgrade")}</span>
              </>
            )}
          </Link>
        )}
        {showCollapseButton && (
          <Button type="button" variant="ghost" size="sm" className="w-full" onClick={onToggleCompact}>
            {compact ? <ChevronRight className="size-4" /> : <><ChevronLeft className="size-4" /><span>{t("dashboard.collapseSidebar")}</span></>}
          </Button>
        )}
      </div>
    </aside>
  );
}
