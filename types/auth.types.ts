export type Role =
  | "SUPER_ADMIN"
  | "OWNER"
  | "MANAGER"
  | "CHEF"
  | "WAITER";

export type SubscriptionStatus =
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELLED"
  | "EXPIRED";

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  role: Role;
  hotelId?: string | null;
  avatarUrl?: string | null;
}

export interface HotelProfile {
  id: string;
  name: string;
  slug: string;
  slogan?: string | null;
  logoUrl?: string | null;
  brandColor?: string | null;
  address?: string | null;
  phone?: string | null;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price?: number;
  maxTables?: number;
  maxStaff?: number;
  hasAnalytics?: boolean;
  hasInventory?: boolean;
  includedSmsCredits?: number;
  features?: Record<string, boolean>;
  [key: string]: unknown;
}

export interface SubscriptionSummary {
  status: SubscriptionStatus;
  endDate: string;
  maxTables: number;
  maxStaff: number;
  hasAnalytics: boolean;
  plan?: SubscriptionPlan | null;
  futureFeatures?: Record<string, boolean>;
}
