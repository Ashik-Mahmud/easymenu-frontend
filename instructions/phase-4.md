Now let's build Step 3: the Customer QR Web App (`/m/[qrToken]`) for "EasyMenu".

This is the most-used screen in the entire product, accessed primarily on mobile phones by scanning a table/cabin QR code (no login required). Make it feel like a fast, native, ultra-clean mobile food-ordering app with zero clutter.

Follow our established design system:
- Mobile-first (`max-w-md mx-auto` centered cleanly on desktop with subtle border/shadow, full-bleed on mobile).
- Minimalistic Zinc neutrals + dynamic `--primary` brand color + full Dark/Light mode support.
- 100% multilingual using `next-intl` (Bangla default + English). Add all new keys to BOTH `messages/bn.json` and `messages/en.json`.
- Use `lib/api.ts` + `@tanstack/react-query` + `stores/cart.store.ts` + `socket.io-client` + `sonner` toasts.

Please implement Step 3 step-by-step:

================================================================
1. PUBLIC QR LAYOUT & DATA FETCHING (`app/(public)/m/[qrToken]/`)
================================================================
- Create a clean `app/(public)/m/layout.tsx` (no dashboard sidebar, no marketing footer).
- Create TypeScript interfaces in `types/public-menu.types.ts` matching our backend:
  - `PublicMenuResponse`: `{ hotel: { id, name, slogan, logoUrl, currency, vatPercentage }, table: { id, name }, canOrder: boolean, requireTableUnlock: boolean, categories: PublicCategory[] }`
  - `PublicCategory`: `{ id, name, sortOrder, items: PublicMenuItem[] }`
  - `PublicMenuItem`: `{ id, name, description, price, imageUrl, preparationTime, isAvailable }`
  - `PublicOrder`: `{ id, invoiceNumber, status, paymentStatus, subTotal, vatAmount, discount, grandTotal, customerNote, items[], createdAt }`
- Fetch `GET /public/menu/${qrToken}` via React Query.
- Handle error states gracefully:
  - Invalid QR / Inactive Table / Expired Hotel Subscription -> show a clean, friendly multilingual error card ("Menu currently unavailable").
  - Loading state -> clean mobile skeleton cards.

================================================================
2. MOBILE-FIRST MENU UI COMPONENTS (`components/public-menu/`)
================================================================
A) Sticky Top Header:
- Hotel Logo (or clean initial avatar) + Hotel Name + subtle Table/Cabin badge (e.g., `Cabin-03`).
- Right side: Compact `LanguageToggle` (`বাং`/`EN`) + `ThemeToggle` + Quick Service Bell button (opens Service Request sheet).
- If `canOrder === false`: render a clean, non-intrusive amber info banner directly below the header:
  - Bangla: "মেনু দেখুন। অর্ডার করতে অনুগ্রহ করে ওয়েটারকে টেবিল আনলক করতে বলুন।"
  - English: "Browse our menu. Please ask a waiter to unlock your table to place an order."

B) Search & Sticky Category Pills:
- Compact search input to filter menu items by name/description in real time.
- Horizontally scrollable sticky category tabs (`All` + each active category). Clicking a category filters or smoothly scrolls to that section.

C) Clean Menu Item Cards:
- Compact horizontal card layout (perfect for mobile):
  - Left: Item name, short 2-line description, prep time badge (if set, e.g., `15 min`), and bold formatted price (`৳250`).
  - Right: Rounded square food thumbnail (`imageUrl` with clean placeholder fallback) + sleek `+ Add` button (or `- [qty] +` stepper when already in cart).
  - Enforce item quantity cap of `20` per item (matching backend anti-prank guard).
  - If `canOrder === false`, disable the `+ Add` button cleanly (or show a subtle toast explaining table needs unlock).

================================================================
3. FLOATING CART BAR & CHECKOUT SHEET
================================================================
- Use our `stores/cart.store.ts` (persisted in localStorage and keyed by `qrToken`).
- When cart has items and `canOrder === true`, show a sleek fixed **Bottom Floating Cart Bar** (`items count` • `estimated subtotal` • `View Cart / অর্ডার করুন`).
- Clicking it opens a mobile-friendly bottom `Sheet` (`cart-checkout-sheet.tsx`):
  - List of cart items with `- / +` quantity controls and remove option.
  - Optional collapsible or compact fields:
    - `customerNote` (e.g., "ঝাল কম দেবেন / Less spicy")
    - Optional `customerName` and `customerPhone` (clearly labeled as Optional — NEVER required).
  - Price breakdown: `Subtotal`, `VAT (X%)` (only if `hotel.vatPercentage > 0`), and `Grand Total`.
  - Submit button calls `POST /public/orders/${qrToken}`.
  - On success:
    - Clear the cart for this `qrToken`.
    - Save the returned `order.id` in `localStorage` under `easymenu_active_orders_${qrToken}` (so if the customer refreshes the browser, they can still track their live order!).
    - Show success toast and automatically open the **Live Order Tracker Sheet**.
  - On error (e.g., 400 max 2 pending orders, 403 table locked, 429 rate limit): show the clean error message via `sonner` toast.

================================================================
4. QUICK SERVICE REQUESTS SHEET (`service-request-sheet.tsx`)
================================================================
- Accessible from a floating/header **"ওয়েটার / বিল"** button.
- 4 clean large tap-friendly grid buttons:
  1. `CALL_WAITER` (ওয়েটার ডাকুন / Call Waiter)
  2. `REQUEST_BILL` (বিল দিন / Request Bill)
  3. `NEED_WATER` (পানি লাগবে / Need Water)
  4. `CLEAN_TABLE` (টেবিল পরিষ্কার / Clean Table)
- Calls `POST /public/service-requests/${qrToken}`.
- Handle `409 Conflict` ("Staff has already been notified") and `429 Too Many Requests` (cooldown) gracefully with friendly info toasts.
- Disable buttons with a clear message if `canOrder === false`.

================================================================
5. LIVE ORDER TRACKER WITH SOCKET.IO (`order-tracker-sheet.tsx`)
================================================================
- If the customer has any active orders saved in `localStorage` for this `qrToken`, show a compact floating pill above the cart bar (or in the header): e.g., `Track Order #INV-...` with a pulsing status dot.
- Opening it fetches `GET /public/orders/${orderId}` and connects to Socket.IO (`process.env.NEXT_PUBLIC_SOCKET_URL + '/realtime'`):
  - Emits `join:order` with `{ orderId }`.
  - Listens for `order:updated` and updates the UI in real time without page reload!
- Displays a clean visual step progress bar:
  `PENDING` -> `CONFIRMED` -> `PREPARING` -> `SERVED` -> `COMPLETED` (or a red badge if `CANCELLED`).
- Shows invoice number, ordered items, and grand total.
- Cleanly disconnects socket on unmount.

================================================================
6. VERIFICATION
================================================================
- Ensure all new strings are in BOTH `messages/bn.json` and `messages/en.json`.
- Run `npm run build` and fix all TypeScript, ESLint, or Next.js errors until the build passes with 0 errors.