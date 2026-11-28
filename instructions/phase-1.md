We are building the frontend for "EasyMenu" (a multi-tenant SaaS QR restaurant ordering, POS, accounting & HR management platform) inside this already-initialized Next.js (App Router + TypeScript + Tailwind CSS) repository.

First, inspect the existing directory structure (check if `src/` is used, Tailwind v3 vs v4, and existing `package.json`) and adapt all file paths cleanly to match this repo without re-initializing Next.js.

Please implement Step 1 (Frontend Foundation) step-by-step:

================================================================
1. PACKAGES & SHADCN/UI SETUP
================================================================
- Install runtime packages:
  axios, @tanstack/react-query, zustand, next-intl, next-themes, lucide-react, sonner, react-hook-form, zod, @hookform/resolvers, clsx, tailwind-merge, class-variance-authority, date-fns, socket.io-client, qrcode.react, recharts
- Set up shadcn/ui (minimalistic Zinc neutral base) and add/create clean reusable UI components:
  button, card, input, label, badge, dialog, dropdown-menu, collapsible, sheet, separator, skeleton, tooltip, avatar.
- Create `.env.local` and `.env.example` with:
  NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
  NEXT_PUBLIC_SOCKET_URL=http://localhost:5000

================================================================
2. TYPOGRAPHY, DARK/LIGHT THEME & CURATED BRAND COLOR PRESETS
================================================================
- Load Google Fonts via `next/font/google` in root layout:
  - `Hind_Siliguri` (weights 400, 500, 600, 700, variable `--font-bn`) for crisp Bangla typography
  - `Plus_Jakarta_Sans` (weights 400, 500, 600, 700, variable `--font-en`) for clean English UI
- Configure `globals.css` with clean Zinc neutral surfaces:
  - Light: background #FAFAFA, surface/card #FFFFFF, text #18181B, muted #71717A
  - Dark: background #09090B, surface/card #18181B, text #FAFAFA, muted #A1A1AA
- Add 6 curated, high-contrast brand color presets in `globals.css` controlled via `[data-brand="..."]` on `<html>` (supporting both light and dark modes with accessible `--primary` and `--primary-foreground`):
  - `orange` (DEFAULT: Warm Orange #EA580C light / #F97316 dark)
  - `emerald` (#059669 light / #10B981 dark)
  - `indigo` (#4F46E5 light / #6366F1 dark)
  - `rose` (#E11D48 light / #F43F5E dark)
  - `amber` (#D97706 light / #F59E0B dark)
  - `slate` (#334155 light / #E2E8F0 dark)
- Create a `stores/brand-theme.store.ts` (Zustand with persist) and `BrandThemeSync` component that applies `document.documentElement.setAttribute('data-brand', brand)` so Super Admin (and future Pro tenants) can switch the primary color live without page reload.
- Set up `next-themes` (`ThemeProvider` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`).

================================================================
3. MULTILINGUAL SETUP (`next-intl` — BANGLA DEFAULT + ENGLISH, NO URL PREFIX)
================================================================
- Configure `next-intl` in cookie-based mode (WITHOUT `/bn` or `/en` URL routing so public QR URLs stay clean like `/m/[qrToken]`):
  - Default locale: `bn` (Bangla), supported locales: `['bn', 'en']` (easily extensible later).
  - Read locale from cookie `EASYMENU_LOCALE` in `i18n/request.ts` (fallback to `'bn'`).
  - Create a clean `setLocale(locale)` server action (or cookie helper + `router.refresh()`) so toggling Bangla/English updates the entire UI seamlessly.
  - Wrap root layout with `NextIntlClientProvider`.
- Create `messages/bn.json` and `messages/en.json` with clean, natural Bangla and English keys for:
  - `common` (save, cancel, delete, edit, search, loading, confirm, back, upgrade, locked, active, expired)
  - `nav` (all Hotel Dashboard & Super Admin menu and collapsible sub-menu labels)
  - `auth` (login, register, logout, phone, password, forgotPassword)
  - `subscription` (upgradeTitle, upgradeDescription, upgradeButton, trialExpired, currentPlan, proFeature)
  - `theme` (light, dark, system, language, brandColor)

================================================================
4. API CLIENT, REACT QUERY & ZUSTAND STORES
================================================================
- Create `types/auth.types.ts` matching our NestJS backend:
  - Roles: `'SUPER_ADMIN' | 'OWNER' | 'MANAGER' | 'CHEF' | 'WAITER'`
  - SubscriptionStatus: `'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'EXPIRED'`
  - `UserProfile`, `HotelProfile`, `SubscriptionPlan`, `SubscriptionSummary` (including `maxTables`, `maxStaff`, `hasAnalytics`, `status`, `endDate`, and optional future feature flags record).
- Create `stores/auth.store.ts` (Zustand with persist):
  - Stores `accessToken`, `refreshToken`, `user`, `hotel`, `subscription`, `isHydrated`.
  - Actions: `setAuth`, `updateTokens`, `setUserContext`, `logout`.
  - Also sets/clears a lightweight non-sensitive cookie `easymenu_auth=1` on login/logout so Next.js `middleware.ts` can protect `/dashboard/*` and `/admin/*` at the edge.
- Create `stores/cart.store.ts` (Zustand with persist) for the customer QR menu cart (keyed by `qrToken` so switching tables doesn't mix carts).
- Create `lib/api.ts`:
  - Axios instance with `baseURL = process.env.NEXT_PUBLIC_API_URL`.
  - Request interceptor: attaches `Authorization: Bearer <accessToken>` from `auth.store`.
  - Response interceptor:
    - Unwraps backend standard response cleanly when needed.
    - On `401 Unauthorized`: queues concurrent failed requests, calls `POST /auth/refresh-token` once, updates tokens, retries queued requests; if refresh fails, calls `logout()` and redirects to `/login`.
    - On `403 Forbidden` with subscription-expired message: redirects tenant users to `/dashboard/subscription` (avoiding redirect loops if already there).
- Create `providers/app-providers.tsx` combining `ThemeProvider`, `QueryClientProvider` (with sensible defaults: `staleTime: 30_000`, `retry: 1`), `BrandThemeSync`, and `Toaster` (`sonner`, richColors, top-right).

================================================================
5. CENTRALIZED ACCESS CONTROL, COLLAPSIBLE SUB-MENUS & SUBSCRIPTION GATING
================================================================
Create a Single Source of Truth so future plan restrictions require editing only ONE config file:

A) `config/access-control.ts`:
- Define `FeatureKey` type: `'analytics' | 'accounting' | 'hr' | 'activityLogs' | 'customBranding' | 'pos'` (extensible).
- Define `LockedBehavior = 'lock' | 'hide'` (global default constant `DEFAULT_LOCKED_BEHAVIOR: LockedBehavior = 'lock'`).
- Define `NavItem` interface supporting collapsible sub-menus:
  - `id: string`
  - `labelKey: string` (next-intl key)
  - `href?: string` (optional if it is a collapsible parent group)
  - `icon: string` (or LucideIcon)
  - `roles: Role[]`
  - `requiredFeature?: FeatureKey`
  - `lockedBehavior?: LockedBehavior` (defaults to `'lock'`: shows a Lock icon badge and opens the Upgrade Modal on click; if `'hide'`, omits item completely)
  - `showInMobileBottomNav?: boolean` (mark max 4-5 core items for mobile bottom nav)
  - `children?: NavItem[]` (for collapsible sub-menus!)
- Define `HOTEL_NAV_ITEMS`:
  1. Overview (`/dashboard`) — OWNER, MANAGER (bottom nav)
  2. Orders (Collapsible Group: Live Orders `/dashboard/orders`, Manual POS `/dashboard/pos`, Service Requests `/dashboard/service-requests`) — OWNER, MANAGER, CHEF, WAITER (bottom nav)
  3. Tables & QR (`/dashboard/tables`) — OWNER, MANAGER, WAITER (bottom nav)
  4. Menu (Collapsible Group: Categories `/dashboard/menu/categories`, Menu Items `/dashboard/menu/items`) — OWNER, MANAGER, CHEF (bottom nav)
  5. Accounting (Collapsible Group: Expenses `/dashboard/accounting/expenses`, Profit & Loss `/dashboard/accounting/summary`, `requiredFeature: 'accounting'`) — OWNER, MANAGER
  6. HR & Staff (Collapsible Group: Staff `/dashboard/hr/staff`, Attendance `/dashboard/hr/attendance`, Salaries `/dashboard/hr/salaries`, `requiredFeature: 'hr'`) — OWNER, MANAGER
  7. Analytics (`/dashboard/analytics`, `requiredFeature: 'analytics'`, `lockedBehavior: 'lock'`) — OWNER, MANAGER
  8. Activity Logs (`/dashboard/activity-logs`, `requiredFeature: 'activityLogs'`) — OWNER
  9. Subscription (`/dashboard/subscription`) — OWNER, MANAGER (always accessible even when expired)
  10. Hotel Settings (`/dashboard/settings`) — OWNER
- Define `ADMIN_NAV_ITEMS` (for `SUPER_ADMIN`):
  1. Dashboard (`/admin`)
  2. Hotels (`/admin/hotels`)
  3. Subscription Plans (`/admin/plans`)
  4. Appearance & Branding (`/admin/branding`)
  5. Activity Logs (`/admin/activity-logs`)

B) `lib/permissions.ts`:
- `isSubscriptionExpired(subscription)`: checks if status is `EXPIRED` / `CANCELLED` or `endDate < now`.
- `hasFeatureAccess(subscription, featureKey)`: maps backend `subscription.plan` fields cleanly (e.g. `'analytics'` -> `Boolean(plan?.hasAnalytics)`; features not yet restricted by backend default to `true` unless explicitly set `false` in plan, making future plan gating 1-line easy).
- `getNavItemAccess(item, userRole, subscription)` -> returns `{ visible: boolean; locked: boolean; reason?: 'role' | 'feature' | 'expired' }`.
  - If `role` doesn't match -> `{ visible: false, locked: false }` (always hidden for unauthorized roles).
  - If `requiredFeature` is not in plan -> if `lockedBehavior === 'hide'`, `{ visible: false, locked: true }`; if `'lock'` (default), `{ visible: true, locked: true, reason: 'feature' }`.
- `canAccessRoute(pathname, user, subscription)`: walks `HOTEL_NAV_ITEMS` (including `children`) and `ADMIN_NAV_ITEMS` to verify direct URL access.

C) Guard & Gate Components (`components/guards/`):
- `upgrade-plan-modal.tsx`: Global Zustand-controlled modal (`useUpgradeModalStore`) showing a clean Bangla/English prompt with Lock icon, feature name, and a button to go to `/dashboard/subscription`.
- `feature-gate.tsx`: `<FeatureGate feature="analytics" behavior="lock" | "hide">` wrapper for in-page sections/buttons.
- `route-guard.tsx`: Layout-level guard that:
  - Redirects unauthenticated users to `/login`.
  - Redirects expired tenant users to `/dashboard/subscription` (unless already on `/dashboard/subscription`).
  - Redirects wrong-role users to their default home route (`/admin` for SUPER_ADMIN, `/dashboard` for OWNER/MANAGER, `/dashboard/orders` for CHEF/WAITER).
  - Renders a clean `<UpgradePlanWall />` if the route's `requiredFeature` is locked on the current plan.

D) `middleware.ts`:
- Lightweight edge guard redirecting unauthenticated requests (`!req.cookies.get('easymenu_auth')`) away from `/dashboard/:path*` and `/admin/:path*` to `/login`, while keeping `/m/:path*`, `/login`, `/register`, and `/` completely public.

================================================================
6. VERIFICATION
================================================================
- Create a minimal temporary home page (`/` or status check) showing the EasyMenu logo/slogan, working Bangla/English toggle, Light/Dark toggle, and Brand Color preset switcher so I can immediately verify Step 1 in the browser.
- Run `npm run build` and fix all TypeScript, ESLint, or Next.js errors until the build succeeds with 0 errors.