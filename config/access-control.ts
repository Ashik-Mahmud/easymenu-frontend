import type { Role } from "@/types/auth.types";

export type FeatureKey =
  | "analytics"
  | "accounting"
  | "hr"
  | "activityLogs"
  | "customBranding"
  | "pos"
  | "inventory";

export type LockedBehavior = "lock" | "hide";
export const DEFAULT_LOCKED_BEHAVIOR: LockedBehavior = "lock";

export interface NavItem {
  id: string;
  labelKey: string;
  href?: string;
  icon: string;
  roles: Role[];
  requiredFeature?: FeatureKey;
  lockedBehavior?: LockedBehavior;
  showInMobileBottomNav?: boolean;
  children?: NavItem[];
}

export const HOTEL_NAV_ITEMS: NavItem[] = [
  { id: "overview", labelKey: "nav.overview", href: "/dashboard", icon: "layout-dashboard", roles: ["OWNER", "MANAGER"], showInMobileBottomNav: true },
  {
    id: "orders", labelKey: "nav.orders", icon: "shopping-cart", roles: ["OWNER", "MANAGER", "CHEF", "WAITER"], showInMobileBottomNav: true,href: "/dashboard/orders",
    children: [
      { id: "live-orders", labelKey: "nav.liveOrders", href: "/dashboard/orders", icon: "bell", roles: ["OWNER", "MANAGER", "CHEF", "WAITER"] },
      { id: "pos", labelKey: "nav.manualPos", href: "/dashboard/pos", icon: "credit-card", roles: ["OWNER", "MANAGER", "CHEF", "WAITER"], requiredFeature: "pos" },
      { id: "service-requests", labelKey: "nav.serviceRequests", href: "/dashboard/service-requests", icon: "concierge-bell", roles: ["OWNER", "MANAGER", "CHEF", "WAITER"] },
    ],
  },
  { id: "tables", labelKey: "nav.tables", href: "/dashboard/tables", icon: "table", roles: ["OWNER", "MANAGER", "WAITER"], showInMobileBottomNav: true },
  { id: "inventory", labelKey: "nav.inventory", href: "/dashboard/inventory", icon: "boxes", roles: ["OWNER", "MANAGER", "CHEF"], requiredFeature: "inventory", lockedBehavior: "lock" },
  { id: "reviews", labelKey: "nav.reviews", href: "/dashboard/reviews", icon: "star", roles: ["OWNER", "MANAGER"] },
  {
    id: "menu", labelKey: "nav.menu", icon: "utensils", roles: ["OWNER", "MANAGER", "CHEF"], showInMobileBottomNav: true, href: "/dashboard/menu/items",
    children: [
      { id: "menu-items", labelKey: "nav.menuItems", href: "/dashboard/menu/items", icon: "list", roles: ["OWNER", "MANAGER", "CHEF"] },
      { id: "categories", labelKey: "nav.categories", href: "/dashboard/menu/categories", icon: "tags", roles: ["OWNER", "MANAGER", "CHEF"] },
    ],
  },
  {
    id: "accounting", labelKey: "nav.accounting", icon: "calculator", roles: ["OWNER", "MANAGER"], requiredFeature: "accounting",
    children: [
      { id: "expenses", labelKey: "nav.expenses", href: "/dashboard/accounting/expenses", icon: "receipt", roles: ["OWNER", "MANAGER"], requiredFeature: "accounting" },
      { id: "profit-loss", labelKey: "nav.profitLoss", href: "/dashboard/accounting/summary", icon: "chart-no-axes-combined", roles: ["OWNER", "MANAGER"], requiredFeature: "accounting" },
    ],
  },
  {
    id: "hr", labelKey: "nav.hr", icon: "users", roles: ["OWNER", "MANAGER"], requiredFeature: "hr",
    children: [
      { id: "staff", labelKey: "nav.staff", href: "/dashboard/hr/staff", icon: "user-round", roles: ["OWNER", "MANAGER"], requiredFeature: "hr" },
      { id: "attendance", labelKey: "nav.attendance", href: "/dashboard/hr/attendance", icon: "calendar-check", roles: ["OWNER", "MANAGER"], requiredFeature: "hr" },
      { id: "salaries", labelKey: "nav.salaries", href: "/dashboard/hr/salaries", icon: "banknote", roles: ["OWNER", "MANAGER"], requiredFeature: "hr" },
    ],
  },
  { id: "analytics", labelKey: "nav.analytics", href: "/dashboard/analytics", icon: "chart-column", roles: ["OWNER", "MANAGER"], requiredFeature: "analytics", lockedBehavior: "lock" },
  { id: "sms", labelKey: "nav.sms", href: "/dashboard/sms", icon: "MessageSquare", roles: ["OWNER", "MANAGER"] },
  { id: "activity-logs", labelKey: "nav.activityLogs", href: "/dashboard/activity-logs", icon: "history", roles: ["SUPER_ADMIN"], requiredFeature: "activityLogs" },
  { id: "subscription", labelKey: "nav.subscription", href: "/dashboard/subscription", icon: "badge-dollar-sign", roles: ["OWNER", "MANAGER"] },
  { id: "hotel-settings", labelKey: "nav.hotelSettings", href: "/dashboard/settings", icon: "settings", roles: ["OWNER"] },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { id: "admin-dashboard", labelKey: "nav.adminDashboard", href: "/admin", icon: "layout-dashboard", roles: ["SUPER_ADMIN"] },
  { id: "hotels", labelKey: "nav.hotels", href: "/admin/hotels", icon: "building", roles: ["SUPER_ADMIN"] },
  { id: "plans", labelKey: "nav.plans", href: "/admin/plans", icon: "badge-dollar-sign", roles: ["SUPER_ADMIN"] },
  { id: "admin-sms", labelKey: "nav.adminSms", href: "/admin/sms", icon: "MessageSquare", roles: ["SUPER_ADMIN"] },
  { id: "branding", labelKey: "nav.branding", href: "/admin/branding", icon: "palette", roles: ["SUPER_ADMIN"] },
  { id: "admin-logs", labelKey: "nav.adminActivityLogs", href: "/admin/activity-logs", icon: "history", roles: ["SUPER_ADMIN"] },
];
