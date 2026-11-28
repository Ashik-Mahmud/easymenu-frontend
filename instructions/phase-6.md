Now let's build Step 5 (Final Frontend Step): all remaining Hotel Management Modules (Menu, Accounting, HR, Analytics, Activity Logs, Hotel Settings) and the Super Admin Panel (Hotels, Subscription Plans, Global Activity Logs).

CRITICAL RULES (MUST FOLLOW EVERYWHERE):
1. DO NOT overwrite or modify my already-completed pages (`/dashboard/orders`, `/dashboard/pos`, `/dashboard/tables`, `/dashboard/service-requests`, `/m/[qrToken]`, `/admin/branding`, auth pages, or layout shells). Only build/wire the remaining pages listed below.
2. ALL list pages MUST use true **Server-Side Filtering, Debounced Search (`useDebounce`), and Server-Side Pagination** (`PaginationControls`, `keepPreviousData`, `normalizePaginatedResponse`). NEVER use client-side `.filter()` on paginated lists, and always reset `page` to `1` when any filter/search changes.
3. Use our reusable `<EmptyState />` component for all empty and no-search-results states (with a "Clear Filters" action when filters are active). Never render plain 1-line "No data" text.
4. Maintain our minimalistic, mobile-first design system (shadcn/ui, Zinc neutrals, dynamic `--primary` brand color, full Dark/Light mode, `react-hook-form` + `zod`, `sonner` toasts).
5. 100% multilingual using `next-intl` (Bangla default + English). Add all new keys to BOTH `messages/bn.json` and `messages/en.json`.

Please implement Step 5 cleanly module by module:

================================================================
1. REUSABLE IMAGE UPLOADER (`components/shared/image-upload.tsx`)
================================================================
- Clean, compact image upload dropzone/button calling `POST /uploads/image` (`multipart/form-data`, field `file`).
- Validates file type (`image/jpeg`, `image/png`, `image/webp`) and max size (2MB) client-side before upload.
- Shows thumbnail preview, loading spinner, and remove button (`DELETE /uploads/image` or clear field).

================================================================
2. MENU MANAGEMENT (`/dashboard/menu/`)
================================================================
A) Categories (`/dashboard/menu/categories/page.tsx`):
- `GET /menu/categories` with `page`, `limit`, debounced `search` + `PaginationControls`.
- Create (`POST /menu/categories`), Edit (`PATCH /menu/categories/:id`), Delete (`DELETE /menu/categories/:id` with confirmation) for OWNER, MANAGER.
- Fields: `name`, `sortOrder`, `isActive`.

B) Menu Items (`/dashboard/menu/items/page.tsx`):
- `GET /menu/items` with server-side filters: `page`, `limit`, debounced `search`, `categoryId`, `isAvailable` (`ALL` | `true` | `false`).
- Compact, mobile-first item cards/rows showing thumbnail, name, category badge, price, prep time, and a **1-click Stock Toggle (`isAvailable`)** calling `PATCH /menu/items/:id/availability` (accessible to OWNER, MANAGER, CHEF).
- Create/Edit Dialog/Sheet (OWNER, MANAGER) using `ImageUpload` for `imageUrl`, plus `name`, `categoryId`, `price`, `description`, `preparationTime`, `isAvailable`.
- Soft Delete (`DELETE /menu/items/:id`) with confirmation (OWNER, MANAGER).

================================================================
3. ACCOUNTING (`/dashboard/accounting/`)
================================================================
A) Expenses (`/dashboard/accounting/expenses/page.tsx`):
- `GET /accounting/expenses` with server-side filters: `page`, `limit`, debounced `search`, `category`, `startDate`, `endDate`.
- Create (`POST /accounting/expenses`), Edit (`PATCH /accounting/expenses/:id`), Delete (`DELETE /accounting/expenses/:id`) (OWNER, MANAGER).
- Fields: `title`, `category` (e.g., Groceries, Utility, Rent, Other), `amount`, `expenseDate`, `note`.

B) Profit & Loss Summary (`/dashboard/accounting/summary/page.tsx`, OWNER):
- Date range selector (quick presets: Today, Last 7 Days, This Month, Custom `startDate`/`endDate`) calling `GET /accounting/summary`.
- Clean KPI cards: `Total Sales` (Emerald), `Total Expenses`, `Total Salaries Paid`, and `Net Profit` (Emerald if positive, Rose if negative).
- Clean `recharts` BarChart comparing Sales vs Expenses vs Salaries vs Net Profit.

================================================================
4. HR & STAFF MANAGEMENT (`/dashboard/hr/`)
================================================================
A) Staff (`/dashboard/hr/staff/page.tsx`, OWNER):
- `GET /hr/staff` with `page`, `limit`, debounced `search` + `PaginationControls`.
- Check `meta.total >= subscription.plan.maxStaff` on the "Add Staff" button: if limit reached, show lock indicator and open `UpgradePlanModal` on click.
- Create (`POST /hr/staff`: `name`, `phone`, `email?`, `password`, `role` restricted to `MANAGER | CHEF | WAITER`, `baseSalary`), Edit (`PATCH /hr/staff/:id`), and Soft Delete (`DELETE /hr/staff/:id`).

B) Attendance (`/dashboard/hr/attendance/page.tsx`, OWNER, MANAGER):
- `GET /hr/attendance` with server-side filters: `page`, `limit`, `userId`, `startDate`, `endDate`.
- Clean "Mark Attendance" dialog (`POST /hr/attendance`: `userId`, `date`, `status` [`PRESENT`, `ABSENT`, `LATE`, `LEAVE`], optional `checkIn`, `checkOut`).

C) Salary Payments (`/dashboard/hr/salaries/page.tsx`, OWNER):
- `GET /hr/salaries` with server-side filters: `page`, `limit`, `salaryMonth` (e.g., `2026-11`), `userId`.
- "Record Salary Payment" dialog (`POST /hr/salaries`: `userId`, `salaryMonth`, `amount`, `bonus`, `deduction` — auto-prefill `amount` from selected staff's `baseSalary`).

================================================================
5. ANALYTICS, ACTIVITY LOGS & HOTEL SETTINGS (`/dashboard/`)
================================================================
A) Analytics (`/dashboard/analytics/page.tsx` — already gated by `requiredFeature: 'analytics'`):
- Fetches `GET /dashboard/overview?days=<7|30|90>` with a clean range switcher (`7d`, `30d`, `90d`).
- Displays Revenue Trend chart (`recharts`), Top Selling Items breakdown, and order/table KPIs.

B) Activity Logs (`/dashboard/activity-logs/page.tsx`, OWNER):
- `GET /activity-logs` with server-side filters: `page`, `limit`, debounced `search`, `action`, `entityType`, `startDate`, `endDate`.
- Clean responsive timeline/cards showing user, action badge, entityType, formatted timestamp, IP, and expandable details.

C) Hotel Settings (`/dashboard/settings/page.tsx`, OWNER):
- Fetches `GET /hotels/me` and submits `PATCH /hotels/me`.
- Fields: `logoUrl` (using `ImageUpload`), `name`, `slogan`, `phone`, `address`, `currency`, `vatPercentage`.
- Dedicated highlighted card for **Anti-Prank Table Lock Setting (`requireTableUnlock` toggle)** with a clear Bangla/English explanation of how it locks QR ordering until staff unlocks a table.

================================================================
6. SUPER ADMIN PANEL (`/admin/`)
================================================================
A) Hotels Management (`/admin/hotels/page.tsx`):
- `GET /hotels` with `page`, `limit`, debounced `search` + `PaginationControls`.
- Shows hotel name, phone, plan badge, subscription status/endDate, active status.
- Actions:
  - Toggle Active/Inactive (`PATCH /hotels/:id/status`).
  - **"Renew / Upgrade Subscription"** dialog (`POST /subscriptions/renew` with `hotelId`, `planId`, `billingCycle`, `amount`, `paymentMethod`, `transactionId?`).

B) Subscription Plans (`/admin/plans/page.tsx`):
- `GET /subscriptions/plans`.
- Create (`POST /subscriptions/plans`) and Edit (`PATCH /subscriptions/plans/:id`) dialogs with `name`, `description`, `monthlyPrice`, `yearlyPrice`, `maxTables`, `maxStaff`, `hasAnalytics`, `isActive`.

C) Global Activity Logs (`/admin/activity-logs/page.tsx`):
- `GET /activity-logs` with server-side filters: `page`, `limit`, debounced `search`, `hotelId`, `action`, `entityType`, `startDate`, `endDate`.

================================================================
7. VERIFICATION
================================================================
- Ensure all new strings exist in BOTH `messages/bn.json` and `messages/en.json`.
- Run `npm run build` and fix all TypeScript, ESLint, or Next.js errors until the build passes with 0 errors.