We are building the **Manual Inventory Management** UI on a new branch (`feat/inventory`) for our "EasyMenu" Next.js App Router frontend.

DO NOT overwrite or modify any unrelated existing pages (`/dashboard/orders`, `/dashboard/pos`, `/dashboard/accounting/*`, etc.).
Follow our exact conventions:
- `next-intl` (add all new keys to BOTH `messages/bn.json` and `messages/en.json`).
- Mobile-first shadcn/ui, Zinc neutrals, dynamic `--primary`, Dark/Light mode.
- Server-side filtering + `useDebounce` + `PaginationControls` + `keepPreviousData` + `<EmptyState />`.
- `react-hook-form` + `zod` + `sonner`.

================================================================
1. SUBSCRIPTION & PLAN GATING
================================================================
- `types/auth.types.ts`: Add `hasInventory?: boolean` to `SubscriptionPlan`.
- `lib/permissions.ts`: Map `'inventory'` -> `Boolean(plan?.hasInventory)` inside `hasFeatureAccess`.
- `config/access-control.ts`:
  - Add `'inventory'` to `FeatureKey`.
  - Add `inventory` nav item to `HOTEL_NAV_ITEMS`: `href: '/dashboard/inventory'`, `roles: ['OWNER', 'MANAGER', 'CHEF']`, `requiredFeature: 'inventory'`, `lockedBehavior: 'lock'` (shows Lock icon & opens `UpgradePlanModal` for Free Trial / Basic plans).
- `/admin/plans/page.tsx` (Super Admin):
  - Add `hasInventory` switch/toggle to Create Plan and Edit Plan dialogs and show an Inventory badge on plan cards.

================================================================
2. INVENTORY PAGE (`/dashboard/inventory/page.tsx`)
================================================================
- Top 3 compact KPI cards from `GET /inventory/summary`:
  - `Total Items`
  - `Low Stock Alerts` (Rose highlight if > 0)
  - `Estimated Stock Value`
- Tabs inside the page:
  - **Tab 1: Stock List**
    - Filter bar: Debounced search, `Category` select, `Low Stock Only` toggle chip, plus `+ Add Item` button (OWNER, MANAGER).
    - Responsive item cards/rows showing: Name, Category badge, Current Stock + Unit (red badge if `currentStock <= lowStockAlert`), Last Unit Price, and quick actions:
      - **`+ Stock In`** (Dialog: Quantity, Total Cost, **"Add to today's Expense"** checkbox checked by default, Note -> `POST /inventory/items/:id/stock-in`).
      - **`Adjust / Used`** (Dialog with 2 tabs: **"Deduct Used"** vs **"Set Actual Remaining"** + `USED | WASTE | CORRECTION` reason -> `POST /inventory/items/:id/adjust`).
      - **`History`** (Slide-over Sheet showing paginated `StockMovement` logs -> `GET /inventory/movements?inventoryItemId=...`).
      - Edit metadata & Soft Delete (OWNER, MANAGER).
  - **Tab 2: Usage & Waste Report** (OWNER, MANAGER)
    - Date range presets (Today, Last 7 Days, This Month) calling `GET /inventory/reports/usage`.
    - Summary cards: `Total Purchase Spend`, `Total Waste Cost`.
    - Clean table/cards showing each item's `Total In`, `Total Used`, `Total Waste`, and `Waste Cost`.

================================================================
3. VERIFICATION
================================================================
- Ensure all new Bangla & English keys exist in BOTH `messages/bn.json` and `messages/en.json`.
- Run `npm run build` and fix any TypeScript/ESLint errors until 0 errors.