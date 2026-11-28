Step 3 (Customer QR Web App) is complete. Now let's build Step 4: Live Operations for the Hotel Dashboard — including Global Realtime Socket.IO + Sound Alerts, Live Order Board, Manual POS & Takeaway, Service Requests Queue, and Tables & Printable QR Code Management.

Follow our established design system:
- Minimalistic, clean, mobile-first UI using shadcn/ui + Zinc neutrals + dynamic `--primary` brand color + full Dark/Light mode support.
- 100% multilingual using `next-intl` (Bangla default + English). Add all new keys to BOTH `messages/bn.json` and `messages/en.json`.
- Use `lib/api.ts`, `@tanstack/react-query`, `socket.io-client`, `qrcode.react`, `react-hook-form` + `zod`, and `sonner` toasts.
- Respect Role permissions (`OWNER`, `MANAGER`, `CHEF`, `WAITER`) cleanly in UI actions.

Please implement Step 4 step-by-step:

================================================================
1. GLOBAL REALTIME SOCKET.IO & SOUND ALERTS (`hooks/use-realtime-dashboard.ts`)
================================================================
- Create a reusable notification sound utility (`lib/sound.ts`) using Web Audio API (a crisp, pleasant chime/beep that requires zero external `.mp3` files and works reliably once the user interacts with the page, plus a Mute/Unmute toggle persisted in `localStorage`).
- Create `hooks/use-realtime-dashboard.ts` and mount it inside `(dashboard)/dashboard/layout.tsx`:
  - Connects to `${process.env.NEXT_PUBLIC_SOCKET_URL}/realtime` with `auth: { token: accessToken }`.
  - Listens to:
    - `order:created`: plays alert sound (if unmuted), shows a crisp `sonner` toast ("New Order #INV-... from Cabin-03"), and invalidates React Query keys `['orders']`, `['tables']`, `['dashboard-overview']`.
    - `order:updated`: invalidates `['orders']`, `['tables']`, `['dashboard-overview']`.
    - `service-request:created`: plays alert sound, shows a `sonner` toast ("Cabin-03 requested bill / called waiter"), and invalidates `['service-requests']`.
    - `service-request:resolved`: invalidates `['service-requests']`.
    - `table:updated`: invalidates `['tables']`.
- Wire the Top Header Notification Bell (`dashboard-header.tsx`):
  - Show a live unread count badge (active `PENDING` orders + unresolved `service-requests`).
  - Include a quick Sound Mute/Unmute toggle button in the header or notification popover, plus quick links to `/dashboard/orders` and `/dashboard/service-requests`.

================================================================
2. LIVE ORDERS BOARD (`/dashboard/orders/page.tsx`)
================================================================
- Fetch `GET /orders` with filters:
  - Status tabs: `All Active` (PENDING/CONFIRMED/PREPARING/SERVED), `PENDING`, `CONFIRMED`, `PREPARING`, `SERVED`, `COMPLETED`, `CANCELLED`.
  - Search by invoice number / table / customer phone, and Payment Status filter (`ALL`, `UNPAID`, `PAID`).
- Responsive Order Cards (mobile-friendly grid, 1 col on mobile, 2-3 cols on desktop):
  - Displays Invoice #, Order Type badge (`DINE_IN` with Table Name OR `TAKEAWAY`), time ago, status badge (Amber=Pending, Blue=Confirmed/Preparing, Emerald=Served/Completed, Red=Cancelled), payment badge (`UNPAID`/`PAID`), customer note/name/phone (if present), itemized list, and Grand Total.
- Quick Action Buttons on each card (role-aware):
  - One-click next status button (`PATCH /orders/:id/status`):
    - `PENDING` -> `Confirm` (or `Cancel`)
    - `CONFIRMED` -> `Start Preparing`
    - `PREPARING` -> `Mark Served`
  - **"+ Add Items"** button (OWNER, MANAGER, WAITER — only if order is not `COMPLETED`, `CANCELLED`, or `PAID`):
    - Opens a clean Dialog/Sheet to pick available menu items and quantities -> calls `POST /orders/:id/items`.
  - **"Settle / Pay Bill"** button (OWNER, MANAGER — only if `paymentStatus === 'UNPAID'` and not `CANCELLED`):
    - Opens `payment-modal.tsx`: shows Subtotal, VAT, optional `discount` input (live-recalculates Grand Total), `paymentMethod` selector (`CASH`, `BKASH`, `NAGAD`, `CARD`), and submits `PATCH /orders/:id/payment`.

================================================================
3. MANUAL POS & TAKEAWAY (`/dashboard/pos/page.tsx`)
================================================================
- Clean 2-column desktop / tabbed mobile POS screen for OWNER, MANAGER, WAITER:
  - Left/Main: Search bar + Category filter pills + fast-tap Menu Item cards (fetched from `GET /menu/items?isAvailable=true`). Clicking adds to POS cart with `- / +` controls.
  - Right (or Bottom Sheet on mobile): Order Summary panel:
    - Order Type toggle: `DINE_IN` vs `TAKEAWAY`.
    - If `DINE_IN`: required Table selector (`GET /tables`, showing active tables).
    - Optional inputs: `customerName`, `customerPhone`, `customerNote`.
    - Live Subtotal, VAT (from `hotel.vatPercentage`), and Grand Total.
    - Submit calls `POST /orders`, clears POS cart, shows success toast, and optionally links to `/dashboard/orders`.

================================================================
4. SERVICE REQUESTS QUEUE (`/dashboard/service-requests/page.tsx`)
================================================================
- Fetches `GET /orders/service-requests` (filter toggle: `Pending` default vs `Resolved`).
- Clean, high-visibility mobile cards showing Table Name, Request Type with icon (`CALL_WAITER`, `REQUEST_BILL`, `NEED_WATER`, `CLEAN_TABLE`), and elapsed time.
- One-click **"Mark Resolved"** button calling `PATCH /orders/service-requests/:id/resolve` (OWNER, MANAGER, WAITER).

================================================================
5. TABLES & PRINTABLE QR CODES (`/dashboard/tables/page.tsx`)
================================================================
- Fetches `GET /tables` and checks `subscription.plan.maxTables` limit.
- Top bar: "Add Table" button (OWNER, MANAGER). If `tables.length >= maxTables`, wrap/gate with lock indicator and open `UpgradePlanModal` on click.
- Responsive Table/Cabin Cards:
  - Shows Table Name, capacity, Occupancy status (`Occupied` / `Available`), and Active Orders count.
  - **One-Click Ordering Unlock/Lock Switch** (`PATCH /tables/:id/ordering-status` with `{ isOpenForOrdering }`, accessible to OWNER, MANAGER, WAITER): clearly labeled "Open for Ordering" / "Locked" so staff can unlock a cabin in 1 tap from their phone.
  - **"QR Code"** button opening `table-qr-modal.tsx`:
    - Renders crisp QR code using `qrcode.react` pointing to `${window.location.origin}/m/${table.qrToken}`.
    - Displays Hotel Name, Table Name, and "Scan to Order" label.
    - Includes **"Download PNG"**, **"Print QR Card"** (`window.print()` with clean print-only styles), **"Copy Link"**, and **"Regenerate QR"** (`PATCH /tables/:id/regenerate-qr` with confirmation dialog, OWNER/MANAGER only).
  - Edit (`PATCH /tables/:id`) and Delete (`DELETE /tables/:id`) actions for OWNER/MANAGER.

================================================================
6. VERIFICATION
================================================================
- Ensure all new strings are in BOTH `messages/bn.json` and `messages/en.json`.
- Run `npm run build` and fix all TypeScript, ESLint, or Next.js errors until the build passes with 0 errors.