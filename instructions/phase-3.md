Please ensure EVERY route defined in our `config/access-control.ts` (plus Landing, Public QR, and 404) has an actual Next.js page created and properly linked so clicking any sidebar item, collapsible sub-menu item, or mobile bottom nav item never hits a 404.

Do NOT overwrite already-built working pages (`/login`, `/register`, `/forgot-password`, `/dashboard`, `/dashboard/subscription`, `/admin`)—just verify they exist and are linked properly.

Please execute the following step-by-step:

================================================================
1. REUSABLE PAGE HEADER & SCAFFOLD COMPONENT
================================================================
- Create `components/layout/page-header.tsx`:
  - Clean, mobile-responsive header with `title`, optional `description`, and optional right-side `actions` slot.
- Create `components/layout/module-placeholder.tsx`:
  - Minimalistic, clean card layout (matching our Zinc + dynamic `--primary` theme) showing the module icon, translated title/description, and quick navigation links where appropriate, so upcoming feature pages look clean and intentional until wired with full CRUD in Steps 3–5.

================================================================
2. CREATE & LINK ALL MISSING ROUTES (ZERO 404s)
================================================================
Verify/create every single route below with full Bangla/English (`next-intl`) support and Dark/Light theme support:

A) Marketing & Public Routes:
- `/` (`app/page.tsx`): Clean, minimalistic EasyMenu landing page (Bangla default + English toggle, Light/Dark toggle, slogan, key highlights, and CTA buttons linking to `/register` and `/login`, or `/dashboard` if already logged in).
- `/m/[qrToken]` (`app/(public)/m/[qrToken]/page.tsx`): Clean mobile-first customer QR menu shell displaying the scanned `qrToken` placeholder (ready for Step 3).

B) Hotel Dashboard Routes (`(dashboard)/dashboard/...` — all protected by `<RouteGuard>`):
- `/dashboard/orders` (Live Orders)
- `/dashboard/pos` (Manual POS & Takeaway)
- `/dashboard/service-requests` (Waiter & Bill Requests)
- `/dashboard/tables` (Tables & QR Codes)
- `/dashboard/menu/categories` (Menu Categories)
- `/dashboard/menu/items` (Menu Items)
- `/dashboard/accounting/expenses` (Expenses)
- `/dashboard/accounting/summary` (Profit & Loss Summary)
- `/dashboard/hr/staff` (Staff Management)
- `/dashboard/hr/attendance` (Attendance)
- `/dashboard/hr/salaries` (Salary Payments)
- `/dashboard/analytics` (Analytics — automatically gated by `requiredFeature: 'analytics'` in `<RouteGuard>`)
- `/dashboard/activity-logs` (Activity Logs)
- `/dashboard/settings` (Hotel Settings)

C) Super Admin Routes (`(admin)/admin/...` — all protected for `SUPER_ADMIN`):
- `/admin/hotels` (Hotels Management)
- `/admin/plans` (Subscription Plans Management)
- `/admin/activity-logs` (Global Activity Logs)
- `/admin/branding` (Make this LIVE & FUNCTIONAL now!):
  - Uses our `brand-theme.store.ts` to render the 6 curated Brand Color Presets (`orange`, `emerald`, `indigo`, `rose`, `amber`, `slate`) as clean visual swatch cards with a live preview (buttons, badges, active tabs) so Super Admin can switch the app's primary color immediately.

D) Custom 404 Page:
- `app/not-found.tsx`: Clean, minimalistic multilingual 404 page with a button to go back to `/` or `/dashboard`.

================================================================
3. LINK AUDIT & VERIFICATION
================================================================
- Cross-check every `href` in `HOTEL_NAV_ITEMS` (including all collapsible `children`), `ADMIN_NAV_ITEMS`, Mobile Bottom Nav, Header, and Landing Page to confirm 100% of links resolve to an existing page.
- Add all new page titles and descriptions to BOTH `messages/bn.json` and `messages/en.json`.
- Run `npm run build` and fix any TypeScript, ESLint, or routing errors until the build succeeds with 0 errors.