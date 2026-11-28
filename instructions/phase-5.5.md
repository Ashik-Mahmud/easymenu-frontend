IMPORTANT: I have already made several custom UI and logic changes across the frontend pages. DO NOT overwrite, reset, or redesign my existing layouts, styles, or custom edits.

Instead, perform a SURGICAL REFACTOR on all existing list/dashboard pages to replace client-side filtering with true **Server-Side Filtering, Debounced Search, and Server-Side Pagination** matching our NestJS backend API contract.

================================================================
1. BACKEND CONTRACT & REUSABLE PAGINATION LAYER
================================================================
Our NestJS backend list endpoints accept `PaginationDto` (`page`, `limit`, `search`) plus module-specific query filters, and return:
`{ items: T[], meta: { total: number, page: number, limit: number, totalPages: number } }` (unwrapped from `{ success, statusCode, message, data }`).

Please create these clean reusable utilities first:
- `types/pagination.types.ts`:
  - `PaginationMeta`: `{ total: number; page: number; limit: number; totalPages: number }`
  - `PaginatedResponse<T>`: `{ items: T[]; meta: PaginationMeta }`
  - Helper `normalizePaginatedResponse<T>(raw)` that safely handles `{ items, meta }` (and gracefully falls back if an endpoint ever returns a plain array).
- `hooks/use-debounce.ts`:
  - `useDebounce<T>(value: T, delay = 350)` so typing in search boxes does not spam the backend API on every keystroke.
- `components/shared/pagination-controls.tsx`:
  - Clean, mobile-first, Dark/Light & `next-intl` (Bangla/English) supported pagination bar.
  - Shows: "Showing X–Y of Z" (in Bangla/English), Previous / Next buttons, page indicator (`Page 1 of 5`), and optional `limit` selector (`10`, `20`, `50`).
  - Automatically hides or stays compact when `totalPages <= 1`.

================================================================
2. SERVER-SIDE FILTERING & PAGINATION RULES (APPLY TO ALL EXISTING LIST PAGES)
================================================================
Inspect all currently built pages in `app/(dashboard)/dashboard/...` and `app/(admin)/admin/...`, and upgrade ONLY their data-fetching, filter state, and pagination without breaking my custom UI changes:

- Remove client-side `.filter(...)` on fetched list arrays wherever the backend supports the filter.
- Pass all active filters + `page` + `limit` + debounced `search` as `params` to `api.get(...)` (omit empty/`'ALL'`/`undefined` params so URLs stay clean).
- Include all filter params (`page`, `limit`, `debouncedSearch`, `status`, etc.) inside the React Query `queryKey` AND use `placeholderData: keepPreviousData` (from `@tanstack/react-query`) so changing pages or filters transitions smoothly without layout flicker.
- Always reset `page` back to `1` whenever any search term or filter changes.

Wire exact backend query parameters for each module that currently exists in the repo:
1. Live Orders (`/dashboard/orders` -> `GET /orders`):
   - Params: `page`, `limit`, `search` (debounced), `status` (omit if `ALL`), `paymentStatus` (`UNPAID` | `PAID`, omit if `ALL`), `tableId` (if table filter exists), and optional date range (`startDate`, `endDate`) if present.
   - Note: If there is an "All Active" tab that the backend doesn't have a single enum for, either pass supported statuses or keep only the minimal active-tab handling while still paginating & passing `search`/`paymentStatus` to the backend.
2. Service Requests (`/dashboard/service-requests` -> `GET /orders/service-requests`):
   - Params: `page`, `limit`, `search`, `isResolved` (`true` | `false`).
3. Tables & QR (`/dashboard/tables` -> `GET /tables`):
   - Params: `page`, `limit`, `search` (debounced). Keep total count from `meta.total` for checking `plan.maxTables` limit!
4. Manual POS (`/dashboard/pos` -> `GET /menu/items` & `GET /menu/categories`):
   - Pass `isAvailable: true`, `categoryId` (when a category pill is selected), `search` (debounced), and `limit` (e.g., `50` or paginated) to `GET /menu/items`.
5. Menu Categories & Items (if already wired -> `GET /menu/categories`, `GET /menu/items`):
   - `GET /menu/items` params: `page`, `limit`, `search`, `categoryId`, `isAvailable`.
6. Any other existing list pages (Hotels `/admin/hotels`, Expenses, Staff, Attendance, Salaries, Activity Logs):
   - Wire `page`, `limit`, `search`, and their backend filters (`category`, `userId`, `salaryMonth`, `action`, `entityType`, `startDate`, `endDate`) cleanly.

================================================================
3. TRANSLATIONS & VERIFICATION
================================================================
- Add pagination translation keys (`showing`, `of`, `previous`, `next`, `page`, `perPage`, `noResults`) to BOTH `messages/bn.json` and `messages/en.json`.
- Verify none of my custom UI changes were reverted.
- Run `npm run build` and fix any TypeScript or ESLint errors until the build passes with 0 errors.