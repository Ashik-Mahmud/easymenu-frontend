Redesign the Profit & Loss Summary page (`/dashboard/accounting/summary/page.tsx`) in our Next.js + Tailwind + shadcn/ui + next-intl "EasyMenu" frontend to display EVERY field from the upgraded `GET /accounting/summary` API.

Design Style (STRICT):
- Ultra-minimalistic, calm, Linear/Vercel-inspired aesthetic (no loud borders, no heavy colored header bars, no clutter).
- Clean Zinc neutral cards (`rounded-2xl border border-border/70 bg-card`), subtle `1px` dividers (`border-border/50`), generous breathing room, and `tabular-nums` on every monetary figure.
- Restrained semantic color: use emerald/rose ONLY for Net Profit / Profit Margin sign and subtle status dots. Everything else stays clean foreground/muted-foreground.
- Mobile-first responsive layout with full Dark/Light mode support.
- 100% multilingual using `next-intl` — add all new translation keys to BOTH `messages/bn.json` and `messages/en.json`.

Keep existing behavior:
- `OWNER` role guard (`labels("ownerOnly")`).
- Date range selector: `today`, `week`, `month`, `custom` (`startDate` / `endDate`), fetching `GET /accounting/summary` via React Query (`enabled: isHydrated && Boolean(accessToken) && user?.role === "OWNER"`).
- Currency formatting via `Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 })`.

================================================================
1. TYPES (`types/accounting.types.ts`)
================================================================
Create/update the response interface to match the backend exactly:

export interface PaymentMethodBreakdown {
  paymentMethod: string;
  orderCount: number;
  amount: number;
}

export interface ExpenseCategoryBreakdown {
  category: string;
  count: number;
  amount: number;
}

export interface ProfitLossSummary {
  startDate: string;
  endDate: string;
  totalSales: number;
  totalExpenses: number;
  totalSalariesPaid: number;
  netProfit: number;
  totalOutflow: number;
  profitMargin: number;
  salesBreakdown: {
    orderCount: number;
    grossSales: number;
    totalDiscount: number;
    totalVat: number;
    netSalesExclVat: number;
    averageOrderValue: number;
    unpaidOrderCount: number;
    unpaidAmount: number;
    byPaymentMethod: PaymentMethodBreakdown[];
  };
  expenseBreakdown: {
    count: number;
    byCategory: ExpenseCategoryBreakdown[];
  };
  salaryBreakdown: {
    paymentCount: number;
    baseAmount: number;
    bonus: number;
    deduction: number;
    totalPaid: number;
  };
}

================================================================
2. MODULAR COMPONENT BREAKDOWN (`components/accounting/profit-loss/`)
================================================================
Keep `page.tsx` thin and clean by splitting the UI into these focused components:

1. `date-range-bar.tsx`
   - Compact segmented pill selector for `today | week | month | custom`.
   - When `custom` is selected, show clean inline `startDate` & `endDate` date inputs.
   - Show the active formatted date span subtly on the right (from `data.startDate` – `data.endDate`).

2. `kpi-cards-row.tsx`
   - 4-column responsive grid (`grid gap-3 sm:grid-cols-2 xl:grid-cols-4`):
     - **Total Sales**: `totalSales` + subtle subtext: `{orderCount} orders · Avg {averageOrderValue}`
     - **Total Expenses**: `totalExpenses` + subtle subtext: `{expenseBreakdown.count} entries`
     - **Total Salaries Paid**: `totalSalariesPaid` + subtle subtext: `{salaryBreakdown.paymentCount} payments`
     - **Net Profit**: `netProfit` (emerald if >= 0, rose if < 0) + compact margin pill `{profitMargin}%`
   - Keep each card minimal: small muted label, crisp `text-2xl font-semibold tabular-nums` number, and 1 muted caption line.

3. `cashflow-chart-card.tsx`
   - Clean `recharts` BarChart inside a card comparing `Sales`, `Total Outflow`, `Expenses`, `Salaries`, and `Net Profit` (`ResponsiveContainer`, dashed horizontal grid only, no vertical grid, rounded top bar corners, theme-aware tooltip formatting currency properly).
   - Keep it balanced beside or above the P&L statement card.

4. `pnl-statement-card.tsx`
   - A classic, scannable **Income Statement (ledger-style)** card with clean key-value rows separated by subtle `border-border/40` hairlines:
     - **Revenue**:
       - Gross Sales (`grossSales`)
       - Less: Discounts (`-totalDiscount`)
       - Less: VAT Collected (`-totalVat`)
       - **Net Sales (excl. VAT)** (`netSalesExclVat`, bold row)
     - **Outflows**:
       - Operating Expenses (`totalExpenses`)
       - Staff Salaries Paid (`totalSalariesPaid`)
       - **Total Outflow** (`totalOutflow`, bold row)
     - **Bottom Line**:
       - **Net Profit** (`netProfit`, highlighted subtle emerald/rose tint) + `Profit Margin` (`profitMargin%`)
   - Subtle muted note at the bottom showing pending receivables if `unpaidOrderCount > 0` (or always shown calmly): `Unpaid / Pending: {unpaidAmount} ({unpaidOrderCount} orders)`.

5. `payment-methods-card.tsx`
   - Displays `salesBreakdown.byPaymentMethod` as clean horizontal rows with:
     - Method label (`CASH`, `BKASH`, `NAGAD`, `CARD`, etc.)
     - Order count (`{orderCount} orders`)
     - Amount (`tabular-nums`) and % share of paid sales
     - Ultra-thin `h-1.5` rounded progress bar (`bg-muted` track, `bg-foreground/75` or `bg-primary` fill).
   - Use a calm empty state if array is empty.

6. `expense-categories-card.tsx`
   - Displays `expenseBreakdown.byCategory` (sorted descending from backend) with:
     - Category name
     - Entry count (`{count} entries`)
     - Amount (`tabular-nums`) and % share of total expenses
     - Ultra-thin `h-1.5` rounded progress bar.
   - Calm empty state if no expenses in range.

7. `salary-breakdown-card.tsx`
   - Compact ledger card for `salaryBreakdown`:
     - Base Salaries (`baseAmount`)
     - Bonuses (`+bonus`)
     - Deductions (`-deduction`)
     - Divider + Total Paid (`totalPaid`, bold) + `{paymentCount} payments`.

8. `summary-skeleton.tsx`
   - Clean loading skeleton matching the KPI row, statement/chart, and breakdown cards so there is no layout jump while loading.

================================================================
3. PAGE LAYOUT (`app/(dashboard)/dashboard/accounting/summary/page.tsx`)
================================================================
Arrange cleanly with `space-y-5`:
1. Header (title + description) + `DateRangeBar`
2. Error alert if `query.isError`
3. Loading state -> `<SummarySkeleton />`
4. `KpiCardsRow`
5. 2-column grid (`grid gap-4 lg:grid-cols-12`):
   - Left (`lg:col-span-5`): `PnlStatementCard`
   - Right (`lg:col-span-7`): `CashflowChartCard`
6. 3-column grid (`grid gap-4 lg:grid-cols-3`):
   - `PaymentMethodsCard`
   - `ExpenseCategoriesCard`
   - `SalaryBreakdownCard`

================================================================
4. VERIFICATION
================================================================
- Confirm all new translation keys exist in BOTH `messages/bn.json` and `messages/en.json`.
- Verify every single field from `ProfitLossSummary` is rendered cleanly with safe `?? 0` / `?? []` fallbacks.
- Run `npm run build` and fix any TypeScript or ESLint errors until the build succeeds with 0 errors.