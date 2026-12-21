We are implementing the **Reviews & Feedback** frontend feature for our "EasyMenu" Next.js (App Router + TypeScript + Tailwind CSS + shadcn/ui + next-intl) app, matching our newly built NestJS backend APIs.

CRITICAL RULES (MUST FOLLOW EVERYWHERE):
1. DO NOT overwrite, reset, or redesign my existing page layouts, colors, or custom UI edits. Make ONLY surgical additions for the Reviews & Feedback feature.
2. Ultra-minimalistic, clean, mobile-first design (Zinc neutrals + dynamic `--primary` brand color + full Dark/Light mode support).
3. 100% multilingual using `next-intl` (Bangla default + English). Add ALL new keys under a `reviews` namespace (and nav label under `nav`) in BOTH `messages/bn.json` and `messages/en.json`.
4. Use existing shared utilities: `lib/api.ts`, `@tanstack/react-query`, `hooks/use-debounce.ts`, `types/pagination.types.ts` (`normalizePaginatedResponse`), `components/shared/pagination-controls.tsx`, `components/shared/empty-state.tsx`, and `sonner` toasts.

================================================================
1. TYPES & SHARED STAR RATING COMPONENT
================================================================
A) Create `types/review.types.ts`:
- `ReviewItem`: `{ id, rating, comment, customerName, isVerified, isVisible?, ownerReply, repliedAt, createdAt, menuItem?: { id, name, imageUrl } | null, table?: { id, name } | null, order?: { id, invoiceNumber } | null }`
- `ReviewSummary`: `{ overallRating: number; totalReviews: number; lowRatingCount: number; verifiedCount: number; ratingBreakdown: Record<1 | 2 | 3 | 4 | 5, number> }`
- `PublicReviewPayload`: `{ orderId?: string; customerName?: string; overall?: { rating: number; comment?: string }; items?: Array<{ menuItemId: string; rating: number; comment?: string }> }`
- Update `types/public-menu.types.ts`:
  - Add optional `averageRating?: number` and `reviewCount?: number` on `PublicMenuItem`.
  - Add optional `hasOverallReview?: boolean` and `reviewedMenuItemIds?: string[]` on `PublicOrder`.

B) Create `components/shared/star-rating.tsx`:
- Minimalistic, accessible 1–5 star component supporting:
  - Read-only compact display (`size="xs" | "sm" | "md"`, optional `average` + `(count)` text)
  - Interactive tap-friendly picker (`interactive`, `value`, `onChange`, clean Amber star fill on hover/active, keyboard accessible).

================================================================
2. CUSTOMER QR SIDE (`/m/[qrToken]` — SURGICAL ADDITIONS)
================================================================
A) Menu Item Cards (`components/public-menu/`):
- Only when `(item.reviewCount ?? 0) > 0`, show a tiny, clean rating badge (e.g., `★ 4.6 (18)`) alongside price or prep time. Hide completely when `reviewCount` is `0` so new hotels look clean.

B) Menu Item Detail Modal (`components/shared/menu-item-detail-modal.tsx`):
- In `mode="public"` (when `qrToken` prop is passed), add a compact **"Reviews"** section below the description:
  - Fetches `GET /public/menu/${qrToken}/items/${item.id}/reviews?page=1&limit=5`.
  - Shows summary (`averageRating`, `reviewCount`) and latest visible reviews (`customerName || Guest`, Verified badge if `isVerified`, star rating, comment, and `ownerReply` in a subtle indented muted box if present).
  - Include a compact toggleable **"Write a Review"** inline form for this item (1–5 star picker, optional short comment max 500 chars, optional name max 80 chars) calling `POST /public/reviews/${qrToken}` with `{ customerName, items: [{ menuItemId: item.id, rating, comment }] }`.
  - Handle `429 Too Many Requests` gracefully with a friendly toast. On success, invalidate both item reviews and public menu queries.

C) Order Tracker Sheet (`components/public-menu/order-tracker-sheet.tsx`):
- When `order.status` is `'SERVED'` or `'COMPLETED'`, show a clean, non-intrusive feedback card inside the sheet:
  - Check both backend (`order.hasOverallReview`, `order.reviewedMenuItemIds`) AND `localStorage` (`easymenu_reviewed_orders_${qrToken}`) so we don't nag after submission.
  - If not yet reviewed: allow rating **Overall Experience** (1–5 stars + optional comment) and each **Ordered Item** (quick 1–5 star taps + optional short comment), plus optional `customerName`.
  - Submit button calls `POST /public/reviews/${qrToken}` with `{ orderId: order.id, customerName, overall, items }`.
  - Handle `409 Conflict` ("Already reviewed") and `429` gracefully. On success, show thank-you state, persist `order.id` in `localStorage`, and invalidate `['public-menu', qrToken]` and `['public-order', order.id]`.

D) Optional Walk-in General Feedback Sheet (`components/public-menu/feedback-sheet.tsx`):
- Triggered by a subtle Feedback (`MessageSquareHeart` / `Star`) icon button in the `/m/[qrToken]` header (or inside the service request sheet footer) so walk-in guests who ordered manually via a waiter can also leave an overall review (`POST /public/reviews/${qrToken}` with `{ customerName, overall: { rating, comment } }`).

================================================================
3. ACCESS CONTROL & REALTIME LOW-RATING ALERT
================================================================
A) Update `config/access-control.ts`:
- Add `Reviews` item to `HOTEL_NAV_ITEMS`:
  - `id: 'reviews'`, `labelKey: 'nav.reviews'`, `href: '/dashboard/reviews'`, `icon: 'Star'` (or matching icon mapping in sidebar), `roles: ['OWNER', 'MANAGER']`.

B) Update `hooks/use-realtime-dashboard.ts`:
- Listen to `review:created` event:
  - Invalidate React Query keys `['reviews']`.
  - If `payload?.hasLowRating === true` (i.e. 1–2★ review received): play alert sound (if unmuted) and show a prominent warning toast (`toast.warning(...)`) showing the table name (if present) and lowest rating so staff can respond before the guest leaves!
  - Otherwise show a subtle info toast (`toast.info(...)`).

================================================================
4. HOTEL DASHBOARD REVIEWS PAGE (`/dashboard/reviews/page.tsx`)
================================================================
Build a clean, ultra-minimalistic, mobile-first moderation & insights page (OWNER, MANAGER):

A) Summary KPI Row (4 compact cards, responsive `grid-cols-2 lg:grid-cols-4`):
- Overall Rating (with star icon)
- Total Reviews
- Low Ratings (`1–2 ★`, subtle Rose accent if > 0)
- Verified Orders (`%` / count from real `orderId`)

B) Compact 1–5 Star Breakdown Bar:
- Minimal horizontal progress bars showing count/percentage for 5★ down to 1★ (clicking a bar can quick-filter by that rating).

C) Server-Side Filter Bar (NO client-side `.filter()`):
- Debounced search input (`useDebounce(search, 350)`), Rating select (`ALL`, `5`, `4`, `3`, `2`, `1`), Visibility select (`ALL`, `VISIBLE`, `HIDDEN`), Verified select (`ALL`, `VERIFIED`, `UNVERIFIED`), optional date range (`startDate`, `endDate`), and Clear Filters button.
- Pass all active filters + `page` + `limit` to `GET /reviews` with `placeholderData: keepPreviousData`.
- Always reset `page` to `1` when any filter/search changes.

D) Review Cards + Moderation Actions:
- Each clean card shows: Star rating, Verified badge, Hidden badge (if `!isVisible`), Dish badge (or "Overall Feedback"), Table name / Invoice # (if linked), Customer Name (or "Guest"), timestamp, comment, and existing `ownerReply` box.
- Actions:
  - **Hide / Show Toggle** (`PATCH /reviews/:id/visibility`)
  - **Reply / Edit Reply** inline dialog (`PATCH /reviews/:id/reply`)
  - **Delete** with confirmation (`DELETE /reviews/:id`)
- Use `<EmptyState />` for empty or no-results states (with "Clear Filters" action when filtered) and `<PaginationControls />` at the bottom.

================================================================
5. TRANSLATIONS & VERIFICATION
================================================================
- Add all new `nav.reviews` and `reviews.*` keys to BOTH `messages/bn.json` and `messages/en.json` with natural Bangla and English copy.
- Ensure every new route/link resolves cleanly (zero 404s) and no existing custom UI was altered.
- Run `npm run build` and fix ALL TypeScript, ESLint, or Next.js errors until the build passes with 0 errors.