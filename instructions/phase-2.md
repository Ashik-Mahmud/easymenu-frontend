Step 1 (Frontend Foundation) is complete. Now let's build Step 2: Auth Pages, Session Hydration, Responsive Hotel Dashboard Shell (with Collapsible Sub-menus & Mobile Bottom Nav), Super Admin Shell, and Starter Pages.

Follow our established design system:
- Minimalistic, clean, mobile-first UI using shadcn/ui + Zinc neutrals + dynamic `--primary` brand color.
- 100% multilingual using `next-intl` (Bangla default + English). Add all new translation keys to BOTH `messages/bn.json` and `messages/en.json`.
- Full Dark/Light mode support.
- Use `react-hook-form` + `zod` + `sonner` toasts for all forms, and `@tanstack/react-query` + `lib/api.ts` for all API calls.

Please implement Step 2 step-by-step:

================================================================
1. SHARED HEADER CONTROLS & AUTH HYDRATION
================================================================
- Create clean reusable components in `components/layout/`:
  - `language-toggle.tsx`: Compact Bangla (`বাং`) / English (`EN`) toggle button using our cookie-based `next-intl` switcher.
  - `theme-toggle.tsx`: Clean Light / Dark / System icon toggle using `next-themes`.
  - `user-menu.tsx`: Avatar dropdown showing user name, role badge, "Change Password" dialog (`PATCH /auth/change-password`), and "Logout" (clears auth store + cookie, redirects to `/login`).
- Create `hooks/use-auth-sync.ts`:
  - Uses React Query to fetch `GET /auth/me` when authenticated and syncs fresh `user`, `hotel`, and `subscription` into `auth.store` so plan upgrades, role changes, or expirations take effect immediately.

================================================================
2. AUTH PAGES (`(auth)/`) — CLEAN, MOBILE-FIRST
================================================================
Create a clean centered `(auth)/layout.tsx` with the EasyMenu brand header, Language Toggle, and Theme Toggle at the top-right.

A) `/login`:
- Phone number + Password form (Zod validated).
- Calls `POST /auth/login`.
- Saves tokens & user context in `auth.store`, fetches `GET /auth/me` if needed, and redirects by role:
  - `SUPER_ADMIN` -> `/admin`
  - `OWNER` / `MANAGER` -> `/dashboard`
  - `CHEF` / `WAITER` -> `/dashboard/orders`
- Links to `/register` ("Start 14-day Free Trial") and `/forgot-password`.

B) `/register`:
- Clean 2-section (or single compact card) Hotel Registration form:
  - Hotel Info: `hotelName` (required), `slogan` (optional), `hotelPhone` (required), `address` (optional)
  - Owner Info: `ownerName` (required), `ownerPhone` (required), `email` (optional), `password` (min 6 chars)
- Calls `POST /auth/register-hotel`.
- On success: saves auth state, shows welcome toast ("14-day Free Trial activated!"), and redirects to `/dashboard`.

C) `/forgot-password`:
- Clean 2-step flow:
  - Step 1: Enter `phone` -> calls `POST /auth/forgot-password` -> shows confirmation toast and moves to Step 2.
  - Step 2: Enter 6-digit `otp` + `newPassword` + `confirmPassword` -> calls `POST /auth/reset-password` -> redirects to `/login`.

================================================================
3. RESPONSIVE HOTEL DASHBOARD SHELL (`(dashboard)/dashboard/layout.tsx`)
================================================================
Wrap the layout with `<RouteGuard>` and call `useAuthSync()`.

A) Collapsible Sidebar (`components/layout/dashboard-sidebar.tsx`):
- Driven 100% by `HOTEL_NAV_ITEMS` from `config/access-control.ts` and `getNavItemAccess(item, user.role, subscription)`.
- Supports **Collapsible Sub-menus** using shadcn `Collapsible`:
  - Parent items with `children` expand/collapse smoothly with a rotating chevron icon.
  - Auto-expand the parent group if any of its child routes matches the current `pathname`.
  - If a parent or child item has `locked: true` (default `'lock'` behavior): render it with a subtle muted style + `Lock` icon badge, and clicking it opens the global `UpgradePlanModal` instead of navigating.
  - If an item has `visible: false` (unauthorized role or `lockedBehavior: 'hide'`): do not render it.
- Support desktop sidebar collapse toggle (expanded vs compact icon-only mode).
- At the bottom of the sidebar, show a subtle **Trial / Subscription Status Pill** (e.g., "Free Trial • 12 days left" with a quick link to `/dashboard/subscription`).

B) Top Header Bar (`components/layout/dashboard-header.tsx`):
- Left: Mobile menu button (opens full navigation `Sheet` drawer on `< md` screens) + Hotel Name & Slogan/Subtitle.
- Right: Notification Bell icon button (placeholder badge for Step 4 realtime alerts), `LanguageToggle`, `ThemeToggle`, and `UserMenu`.

C) Mobile Bottom Navigation (`components/layout/mobile-bottom-nav.tsx`):
- Visible ONLY on mobile (`md:hidden`), fixed at the bottom with safe-area padding and crisp active indicator.
- Renders the core items from `HOTEL_NAV_ITEMS` where `showInMobileBottomNav === true` (max 4 items: Overview, Orders, Tables, Menu — filtered by role) + a 5th **"More"** button that opens the mobile `Sheet` drawer containing the full collapsible navigation (Accounting, HR, Analytics, Subscription, Settings).

================================================================
4. SUPER ADMIN SHELL (`(admin)/admin/layout.tsx`)
================================================================
- Wrap with `<RouteGuard>` (restricted to `SUPER_ADMIN`).
- Clean sidebar driven by `ADMIN_NAV_ITEMS` + mobile `Sheet` drawer + top bar with `LanguageToggle`, `ThemeToggle`, quick Brand Color preset dropdown, and `UserMenu`.

================================================================
5. STARTER PAGES (WIRED TO REAL APIs WITH LOADING SKELETONS)
================================================================
Build clean, responsive starter pages so the shell is immediately testable:
- `/dashboard/page.tsx` (Hotel Overview):
  - Fetches `GET /dashboard/overview`.
  - Displays 4 clean KPI cards (Today's Sales, Today's Orders, Active Orders, Tables Occupied/Total), Top Selling Items list, and a 7-day Revenue Trend chart (`recharts` ResponsiveContainer).
- `/dashboard/subscription/page.tsx` (Subscription & Plans):
  - Fetches `GET /subscriptions/current` and `GET /subscriptions/plans`.
  - Shows current plan badge, status (`TRIALING` / `ACTIVE` / `EXPIRED`), remaining days, and usage progress bars (`tablesUsed / maxTables`, `staffUsed / maxStaff`).
  - Displays available plans in clean responsive cards with Monthly/Yearly toggle.
- `/admin/page.tsx` (Super Admin Overview):
  - Fetches `GET /dashboard/super-admin`.
  - Displays KPI cards (Total Hotels, Active Hotels, Estimated MRR, Expiring Trials in next 3 days) and a clean list of expiring trials.

================================================================
6. VERIFICATION
================================================================
- Ensure all new strings exist in both `messages/bn.json` and `messages/en.json`.
- Run `npm run build` and fix all TypeScript, ESLint, or Next.js errors until the build passes with 0 errors.