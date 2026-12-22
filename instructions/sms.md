We are implementing the frontend UI for the **SMS Credits Wallet & BulkSMSBD Integration** in our "EasyMenu" Next.js (App Router + TypeScript + Tailwind CSS + shadcn/ui + next-intl) repository.

CRITICAL RULES (MUST FOLLOW EVERYWHERE):
1. SURGICAL UPDATES ONLY: Do NOT overwrite, reset, or break any existing custom UI, layouts, or working features (`/m/[qrToken]`, `/dashboard/orders`, `/dashboard/pos`, `/dashboard/hr/salaries`, `/dashboard/subscription`, `/admin/hotels`, `/admin/plans`, auth, or theme/i18n).
2. DESIGN SYSTEM: Maintain our minimalistic, clean, mobile-first design (Zinc neutrals + dynamic `--primary` brand color, full Dark/Light mode support, crisp tabular numbers for credit counts).
3. MULTILINGUAL: Add EVERY new translation key to BOTH `messages/bn.json` and `messages/en.json` (natural Bangla default + clean English).
4. SERVER-SIDE LISTS: All log and transaction tables/lists MUST use server-side filtering, `useDebounce`, `PaginationControls`, `keepPreviousData`, and `normalizePaginatedResponse`, with `<EmptyState />` for empty/no-result states. Always reset `page` to `1` when any filter or search changes.
5. Verify with `npm run build` and fix ALL TypeScript, ESLint, or Next.js errors until the build passes with 0 errors.

================================================================
1. TYPES, API HOOKS & ACCESS CONTROL
================================================================
A) Create `types/sms.types.ts` matching our backend:
- `SmsCreditTransactionType`: `'PLAN_GRANT' | 'ADMIN_TOPUP' | 'DEDUCTION' | 'REFUND' | 'ADJUSTMENT'`
- `SmsPurpose`: `'OTP' | 'BILL_RECEIPT' | 'SALARY_PAID' | 'TEST'`
- `SmsStatus`: `'SENT' | 'FAILED' | 'SKIPPED'`
- `SmsBalanceResponse`: `{ hotelId: string; smsCredits: number }`
- `SmsLogItem`: `{ id, hotelId?, hotel?: { name }, purpose, recipientPhone, message, status, providerResponse?, errorMessage?, createdAt }`
- `SmsCreditTransactionItem`: `{ id, hotelId, hotel?: { name }, type, amount, balanceAfter, pricePaid?, note?, createdAt }`
- `SmsGatewayBalanceResponse`: `{ ok: boolean; balance: string | number | null; raw?: string }`

B) Create `hooks/use-sms-balance.ts`:
- React Query hook fetching `GET /sms/balance` (`queryKey: ['sms', 'balance']`) for authenticated `OWNER` / `MANAGER` users.
- Provide a clean helper to invalidate `['sms', 'balance']` after bill payment SMS, salary payment SMS, or subscription renewal.

C) Update `config/access-control.ts`:
- Add to `HOTEL_NAV_ITEMS` (roles: `['OWNER', 'MANAGER']`):
  - `{ id: 'sms', labelKey: 'nav.sms', href: '/dashboard/sms', icon: 'MessageSquare', roles: ['OWNER', 'MANAGER'] }`
- Add to `ADMIN_NAV_ITEMS` (roles: `['SUPER_ADMIN']`):
  - `{ id: 'admin-sms', labelKey: 'nav.adminSms', href: '/admin/sms', icon: 'MessageSquare', roles: ['SUPER_ADMIN'] }`

================================================================
2. SHOW SMS CREDITS TO OWNER / MANAGER (CLEAR & MINIMAL)
================================================================
- In `components/layout/dashboard-sidebar.tsx` (near the bottom Subscription Status Pill, only for `OWNER` / `MANAGER`):
  - Display a subtle compact link pill showing the live SMS credit balance from `useSmsBalance()` (e.g., Bangla: `SMS: 120` / English: `SMS: 120`), clicking navigates to `/dashboard/sms`.
  - If `smsCredits === 0`, use a subtle amber/rose muted tone so the owner immediately notices credits ran out.
- In `/dashboard/subscription/page.tsx`:
  - Show a clean compact **SMS Credits** stat card with current balance (`smsCredits`) and a quick link to `/dashboard/sms`.
  - On each plan card, show `includedSmsCredits` (e.g., `100 SMS included` / `১০০টি SMS ফ্রি`) when `> 0`.

================================================================
3. HOTEL SMS PAGE (`/dashboard/sms/page.tsx` — OWNER & MANAGER)
================================================================
- Clean page header (`title`, subtle subtitle).
- **Top Summary Row (compact minimalistic cards):**
  1. Available SMS Credits (large tabular number from `GET /sms/balance`, subtle warning note if `0` with instruction to contact admin/renew plan).
  2. Quick info note explaining SMS is short, link-free ASCII (1 segment) and is sent only when enabled on Bill Payment or Salary Payment.
- **2 Clean Tabs (shadcn Tabs or compact segmented toggle):**
  1. **SMS Logs (`GET /sms/logs`):**
     - Filters: debounced `search` (phone/message), `purpose` (`ALL | BILL_RECEIPT | SALARY_PAID | OTP | TEST`), `status` (`ALL | SENT | FAILED | SKIPPED`).
     - Responsive compact cards on mobile / clean table on desktop showing recipient phone, purpose badge, message preview, status badge (`SENT` Emerald, `FAILED` Rose, `SKIPPED` Amber with `errorMessage`), and timestamp.
     - `PaginationControls` + `<EmptyState />`.
  2. **Credit History (`GET /sms/transactions`):**
     - Filter: `type` (`ALL | PLAN_GRANT | ADMIN_TOPUP | DEDUCTION | REFUND | ADJUSTMENT`).
     - Shows type badge, signed credit delta (`+100` Emerald / `-1` muted), `balanceAfter`, optional `pricePaid` (BDT), `note`, and timestamp.
     - `PaginationControls` + `<EmptyState />`.

================================================================
4. SURGICAL HOOKS IN EXISTING ORDER, POS, QR & HR FLOWS
================================================================
A) Optional Phone Micro-Copy:
- In Customer QR Checkout (`components/public-menu/cart-checkout-sheet.tsx`) and Manual POS (`/dashboard/pos`):
  - Keep `customerPhone` completely optional (NEVER required).
  - Add a subtle 1-line helper text directly below the phone input:
    - Bangla: "ফোন নম্বর দিলে বিলের SMS রিসিপ্ট পাবেন (ঐচ্ছিক)"
    - English: "Add phone number to receive an SMS bill receipt (optional)"

B) Bill Payment Modal (`payment-modal.tsx` or wherever `PATCH /orders/:id/payment` is called):
- Add a clean minimalistic `sendSms` checkbox row below payment method/discount:
  - Label: "Send SMS bill receipt to customer" / "কাস্টমারকে SMS বিল রিসিপ্ট পাঠান"
  - Show live remaining credits inline (e.g., `12 credits left` / `১২টি ক্রেডিট বাকি`) from `useSmsBalance()`.
  - Default unchecked (or checked only when both phone exists and credits >= 1 — keep default unchecked if you want zero accidental credit spend, clearly documented in label).
  - Disable checkbox when `!order.customerPhone` (show helper: "No phone number provided") OR `smsCredits < 1` (show helper: "Insufficient SMS credits").
  - Pass `sendSms: boolean` in `PATCH /orders/:id/payment` payload.
  - On success: invalidate `['sms', 'balance']` and if backend returns `smsStatus`, show a clean non-blocking toast info if `SENT`, `SKIPPED`, or `FAILED` (without marking the payment as failed).

C) Salary Payments (`/dashboard/hr/salaries`):
- In the Record Salary Payment dialog (`POST /hr/salaries`):
  - Add a clean minimalistic `sendSms` checkbox row showing remaining credits inline.
  - Disable if selected staff has no `phone` OR `smsCredits < 1`.
  - Pass `sendSms: boolean` in `POST /hr/salaries` payload.
  - On success: invalidate `['sms', 'balance']` and show `smsStatus` toast if applicable.

================================================================
5. SUPER ADMIN SMS MANAGEMENT (`/admin/plans`, `/admin/hotels`, `/admin/sms`)
================================================================
A) `/admin/plans/page.tsx`:
- Add `includedSmsCredits` (integer >= 0) numeric input to Create/Edit Plan dialogs.
- Show `includedSmsCredits` badge/line on each plan card.

B) `/admin/hotels/page.tsx`:
- Display `smsCredits` badge cleanly on each hotel row/card.
- Add **"Manage SMS Credits"** action button opening a compact dialog:
  - Displays current `smsCredits`.
  - Form fields: `type` (`ADMIN_TOPUP` | `ADJUSTMENT`), `amount` (non-zero integer — e.g. `+500` or `-10`), optional `pricePaid` (BDT, shown for `ADMIN_TOPUP`), optional `note`.
  - Calls `POST /admin/sms/hotels/:hotelId/credits`, shows success toast, refreshes hotels list.

C) New `/admin/sms/page.tsx`:
- Top row (2 compact cards):
  1. **BulkSMSBD Gateway Balance** (`GET /admin/sms/gateway-balance`) with a subtle manual Refresh button.
  2. **Send Test SMS** compact form (`phone`, optional short ASCII `message`) calling `POST /admin/sms/test` with inline loading state and toast feedback.
- 2 Clean Tabs:
  1. **Global SMS Logs (`GET /admin/sms/logs`):**
     - Server-side filters: debounced `search`, `hotelId`, `purpose`, `status` + `PaginationControls` + `<EmptyState />`.
  2. **Global Credit Transactions (`GET /admin/sms/transactions`):**
     - Server-side filters: `hotelId`, `type` + `PaginationControls` + `<EmptyState />`.

================================================================
6. VERIFICATION
================================================================
- Confirm all new routes (`/dashboard/sms`, `/admin/sms`) exist and match `config/access-control.ts`.
- Confirm all new translation keys exist in BOTH `messages/bn.json` and `messages/en.json`.
- Confirm zero existing features or custom UI designs were modified/removed.
- Run `npm run build` and fix any TypeScript, ESLint, or Next.js errors until it finishes with 0 errors.