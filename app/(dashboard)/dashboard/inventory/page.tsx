"use client";

import { InventoryAdjustmentDialog } from "@/components/inventory/inventory-adjustment-dialog";
import { StockMovementSheet } from "@/components/inventory/stock-movement-sheet";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import {
    INVENTORY_UNITS,
    type InventoryItem,
    type InventorySummary,
    type InventoryUsageReport,
    type StockAdjustmentPayload,
    type StockInValues,
} from "@/types/inventory.types";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
    type UseQueryResult,
} from "@tanstack/react-query";
import {
    Archive,
    BadgeDollarSign,
    Boxes,
    History,
    LoaderCircle,
    PackagePlus,
    Pencil,
    Plus,
    Search,
    SearchX,
    TriangleAlert,
    type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

interface InventoryFormValues {
  name: string;
  category: string;
  unit: (typeof INVENTORY_UNITS)[number];
  currentStock: number;
  lowStockAlert: number;
  lastPurchasePrice: number;
}

interface StockInFormValues extends StockInValues {
  note: string;
}

type UsageRange = "TODAY" | "LAST_7_DAYS" | "THIS_MONTH";

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getUsageDates(range: UsageRange) {
  const end = new Date();
  const start = new Date(end);
  if (range === "LAST_7_DAYS") start.setDate(start.getDate() - 6);
  if (range === "THIS_MONTH") start.setDate(1);
  return { startDate: localDateKey(start), endDate: localDateKey(end) };
}

export default function InventoryPage() {
  const t = useTranslations("modules.inventory");
  const management = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { isHydrated, accessToken, user } = useAuthStore();
  const canManage = user?.role === "OWNER" || user?.role === "MANAGER";
  const [activeTab, setActiveTab] = useState<"stock" | "report">("stock");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [stockInItem, setStockInItem] = useState<InventoryItem | null>(null);
  const [adjustmentItem, setAdjustmentItem] = useState<InventoryItem | null>(null);
  const [historyItem, setHistoryItem] = useState<InventoryItem | null>(null);
  const [usageRange, setUsageRange] = useState<UsageRange>("LAST_7_DAYS");
  const debouncedSearch = useDebounce(search);
  const usageDates = getUsageDates(usageRange);

  const summaryQuery = useQuery({
    queryKey: ["inventory-summary"],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<InventorySummary>("/inventory/summary");
      return response.data;
    },
  });
  const itemsQuery = useQuery({
    queryKey: ["inventory-items", page, limit, debouncedSearch, category, lowStockOnly],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number | boolean> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (category !== "ALL") params.category = category;
      if (lowStockOnly) params.lowStockOnly = true;
      const response = await api.get<unknown>("/inventory/items", { params });
      return normalizePaginatedResponse<InventoryItem>(response.data, page, limit);
    },
  });
  const categoryOptionsQuery = useQuery({
    queryKey: ["inventory-category-options"],
    enabled: isHydrated && Boolean(accessToken),
    staleTime: 60_000,
    queryFn: async () => {
      const response = await api.get<unknown>("/inventory/items", {
        params: { page: 1, limit: 100 },
      });
      const allItems = normalizePaginatedResponse<InventoryItem>(response.data, 1, 100).items;
      const categories = allItems
        .map((item) => item.category?.trim())
        .filter((value): value is string => Boolean(value));
      return [...new Set(categories)];
    },
  });
  const usageQuery = useQuery({
    queryKey: ["inventory-usage-report", usageDates.startDate, usageDates.endDate],
    enabled: canManage && activeTab === "report" && isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<InventoryUsageReport>("/inventory/reports/usage", {
        params: usageDates,
      });
      return response.data;
    },
  });

  const refreshInventory = () => {
    void queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-usage-report"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-category-options"] });
  };
  const saveItem = useMutation({
    mutationFn: async ({ item, values }: { item: InventoryItem | null; values: InventoryFormValues }) => {
      const categoryValue = values.category.trim() || null;
      if (item) {
        await api.patch(`/inventory/items/${item.id}`, {
          name: values.name.trim(),
          category: categoryValue,
          unit: values.unit,
          lowStockAlert: values.lowStockAlert,
        });
        return;
      }
      await api.post("/inventory/items", {
        ...values,
        name: values.name.trim(),
        category: categoryValue,
      });
    },
    onSuccess: (_response, variables) => {
      toast.success(variables.item ? t("itemUpdated") : t("itemCreated"));
      setItemDialogOpen(false);
      setEditing(null);
      refreshInventory();
    },
  });
  const stockIn = useMutation({
    mutationFn: ({ itemId, values }: { itemId: string; values: StockInFormValues }) =>
      api.post(`/inventory/items/${itemId}/stock-in`, {
        quantity: values.quantity,
        totalCost: values.totalCost,
        addToExpense: values.addToExpense,
        note: values.note.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success(t("stockInRecorded"));
      setStockInItem(null);
      refreshInventory();
    },
  });
  const adjustStock = useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: StockAdjustmentPayload }) =>
      api.post(`/inventory/items/${itemId}/adjust`, payload),
    onSuccess: () => {
      toast.success(t("adjustmentRecorded"));
      setAdjustmentItem(null);
      refreshInventory();
    },
  });
  const removeItem = useMutation({
    mutationFn: (item: InventoryItem) => api.delete(`/inventory/items/${item.id}`),
    onSuccess: () => {
      toast.success(t("itemArchived"));
      setPage(1);
      refreshInventory();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, t("deleteFailed"))),
  });

  const items = itemsQuery.data?.items ?? [];
  const summary = summaryQuery.data;
  const categoryOptions = [...new Set([
    ...(categoryOptionsQuery.data ?? []),
    ...items.map((item) => item.category?.trim()).filter((value): value is string => Boolean(value)),
    ...(category === "ALL" ? [] : [category]),
  ])].sort((first, second) => first.localeCompare(second));
  const numberFormatter = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    maximumFractionDigits: 3,
  });
  const moneyFormatter = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  });

  const itemFields: FormField<InventoryFormValues>[] = [
    { name: "name", label: t("itemName") },
    { name: "category", label: t("category"), placeholder: t("categoryPlaceholder") },
    {
      name: "unit",
      label: t("unit"),
      type: "select",
      options: INVENTORY_UNITS.map((unit) => ({ value: unit, label: t(`units.${unit}`) })),
    },
    ...(!editing
      ? [
          { name: "currentStock" as const, label: t("initialStock"), type: "number" as const, step: "0.001" },
          { name: "lastPurchasePrice" as const, label: t("lastUnitPrice"), type: "number" as const, step: "0.01" },
        ]
      : []),
    { name: "lowStockAlert", label: t("lowStockThreshold"), type: "number", step: "0.001" },
  ];
  const stockInFields: FormField<StockInFormValues>[] = [
    { name: "quantity", label: t("quantity"), type: "number", step: "0.001" },
    { name: "totalCost", label: t("totalCost"), type: "number", step: "0.01" },
    { name: "addToExpense", label: t("addToTodaysExpense"), type: "checkbox" },
    { name: "note", label: t("noteOptional"), type: "textarea" },
  ];
  const hasFilters = Boolean(search.trim()) || category !== "ALL" || lowStockOnly;

  const openNewItemDialog = () => {
    setEditing(null);
    setItemDialogOpen(true);
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("ALL");
    setLowStockOnly(false);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        {canManage && activeTab === "stock" && (
          <Button type="button" onClick={openNewItemDialog}>
            <Plus />
            {t("addItem")}
          </Button>
        )}
      </header>

      {summaryQuery.isError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {t("summaryLoadFailed")}
        </p>
      )}
      <section aria-label={t("summaryTitle")} className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          title={t("totalItems")}
          value={summary ? numberFormatter.format(summary.totalItems) : "—"}
          icon={Boxes}
        />
        <SummaryCard
          title={t("lowStockAlerts")}
          value={summary ? numberFormatter.format(summary.lowStockCount) : "—"}
          icon={TriangleAlert}
          highlight={Boolean(summary?.lowStockCount)}
        />
        <SummaryCard
          title={t("estimatedStockValue")}
          value={summary ? moneyFormatter.format(summary.estimatedStockValue) : "—"}
          icon={BadgeDollarSign}
        />
      </section>

      <div className="flex gap-2 border-b">
        <button
          type="button"
          className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === "stock" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"
          }`}
          aria-current={activeTab === "stock" ? "page" : undefined}
          onClick={() => setActiveTab("stock")}
        >
          {t("stockList")}
        </button>
        {canManage && (
          <button
            type="button"
            className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === "report" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"
            }`}
            aria-current={activeTab === "report" ? "page" : undefined}
            onClick={() => setActiveTab("report")}
          >
            {t("usageReport")}
          </button>
        )}
      </div>

      {activeTab === "stock" ? (
        <section className="space-y-4" aria-label={t("stockList")}>
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8"
                value={search}
                placeholder={t("searchItems")}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              aria-label={t("category")}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm sm:w-48"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">{t("allCategories")}</option>
              {categoryOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <button
              type="button"
              aria-pressed={lowStockOnly}
              className={`min-h-9 rounded-lg border px-3 text-sm transition-colors ${
                lowStockOnly
                  ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                  : "border-input text-muted-foreground hover:bg-muted"
              }`}
              onClick={() => {
                setLowStockOnly((enabled) => !enabled);
                setPage(1);
              }}
            >
              {t("lowStockOnly")}
            </button>
            {hasFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                {empty("clearFilters")}
              </Button>
            )}
          </div>
          {categoryOptionsQuery.isError && (
            <p role="alert" className="text-xs text-destructive">
              {t("categoriesLoadFailed")}
            </p>
          )}

          {itemsQuery.isError ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {t("itemsLoadFailed")}
            </p>
          ) : itemsQuery.isPending ? (
            <div className="flex items-center justify-center py-12" role="status" aria-label={shared("loading")}>
              <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : items.length ? (
            <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => {
                const isLow = item.currentStock <= item.lowStockAlert;
                return (
                  <Card key={item.id} className="overflow-hidden">
                    <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                      <div className="min-w-0 space-y-2">
                        <CardTitle className="truncate text-base">{item.name}</CardTitle>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{item.category || t("uncategorized")}</Badge>
                          {isLow && <Badge variant="destructive">{t("lowStock")}</Badge>}
                        </div>
                      </div>
                      <Badge variant={isLow ? "destructive" : "secondary"} className="shrink-0 tabular-nums font-mono">
                        {numberFormatter.format(item.currentStock)} {t(`units.${item.unit}`)}
                      </Badge>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        {t("lastUnitPrice")}:{" "}
                        <span className="font-medium text-foreground font-mono">
                          {moneyFormatter.format(item.lastPurchasePrice)}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-2 border-t pt-3">
                        {canManage && (
                          <Button type="button" size="sm" onClick={() => setStockInItem(item)}>
                            <PackagePlus />
                            {t("stockIn")}
                          </Button>
                        )}
                        <Button type="button" size="sm" variant="outline" onClick={() => setAdjustmentItem(item)}>
                          <Archive />
                          {t("adjustUsed")}
                        </Button>
                        {canManage && (
                          <>
                            <Button type="button" size="sm" variant="outline" onClick={() => setHistoryItem(item)}>
                              <History />
                              {t("history")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditing(item);
                                setItemDialogOpen(true);
                              }}
                            >
                              <Pencil />
                              {shared("edit")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              disabled={removeItem.isPending}
                              onClick={() => {
                                if (window.confirm(t("deleteConfirm", { name: item.name }))) {
                                  removeItem.mutate(item);
                                }
                              }}
                            >
                              <Archive />
                              {t("archiveItem")}
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={hasFilters ? SearchX : Boxes}
              title={hasFilters ? empty("noMatchesTitle") : t("emptyTitle")}
              description={hasFilters ? empty("noMatchesDescription") : t("emptyDescription")}
              action={hasFilters
                ? { label: empty("clearFilters"), onClick: clearFilters }
                : canManage
                  ? { label: t("addItem"), onClick: openNewItemDialog, icon: Plus }
                  : undefined}
            />
          )}
          {itemsQuery.data && (
            <PaginationControls
              meta={{ ...itemsQuery.data.meta, page, limit }}
              onPageChange={setPage}
              onLimitChange={(value) => {
                setLimit(value);
                setPage(1);
              }}
            />
          )}
        </section>
      ) : (
        <UsageReport
          range={usageRange}
          setRange={setUsageRange}
          query={usageQuery}
          moneyFormatter={moneyFormatter}
          numberFormatter={numberFormatter}
          canManage={canManage}
        />
      )}

      <FormDialog<InventoryFormValues>
        key={`${editing?.id ?? "new"}-${itemDialogOpen ? "open" : "closed"}`}
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        title={editing ? t("editItem") : t("addItem")}
        description={editing ? t("editItemDescription") : t("addItemDescription")}
        submitLabel={editing ? shared("save") : management("create")}
        schema={z.object({
          name: z.string().trim().min(1, management("required")).max(120),
          category: z.string(),
          unit: z.enum(INVENTORY_UNITS),
          currentStock: z.number().min(0),
          lowStockAlert: z.number().min(0),
          lastPurchasePrice: z.number().min(0),
        })}
        defaultValues={{
          name: editing?.name ?? "",
          category: editing?.category ?? "",
          unit: editing?.unit ?? "PCS",
          currentStock: editing?.currentStock ?? 0,
          lowStockAlert: editing?.lowStockAlert ?? 0,
          lastPurchasePrice: editing?.lastPurchasePrice ?? 0,
        }}
        fields={itemFields}
        onSubmit={async (values) => {
          await saveItem.mutateAsync({ item: editing, values });
        }}
        onError={(error) => toast.error(getApiErrorMessage(error, t("saveFailed")))}
      />
      <FormDialog<StockInFormValues>
        key={`stock-in-${stockInItem?.id ?? "closed"}`}
        open={Boolean(stockInItem)}
        onOpenChange={(open) => {
          if (!open) setStockInItem(null);
        }}
        title={t("stockInTitle")}
        description={stockInItem ? t("stockInDescription", { name: stockInItem.name }) : ""}
        submitLabel={t("recordStockIn")}
        schema={z.object({
          quantity: z.number().positive(t("invalidQuantity")),
          totalCost: z.number().min(0, t("invalidCost")),
          addToExpense: z.boolean(),
          note: z.string(),
        })}
        defaultValues={{ quantity: 0, totalCost: 0, addToExpense: true, note: "" }}
        fields={stockInFields}
        onSubmit={async (values) => {
          if (stockInItem) await stockIn.mutateAsync({ itemId: stockInItem.id, values });
        }}
        onError={(error) => toast.error(getApiErrorMessage(error, t("stockInFailed")))}
      />
      <InventoryAdjustmentDialog
        key={adjustmentItem?.id ?? "adjustment-closed"}
        open={Boolean(adjustmentItem)}
        item={adjustmentItem}
        isSaving={adjustStock.isPending}
        onOpenChange={(open) => {
          if (!open) setAdjustmentItem(null);
        }}
        onSubmit={async (payload) => {
          if (adjustmentItem) {
            await adjustStock.mutateAsync({ itemId: adjustmentItem.id, payload });
          }
        }}
        onError={(error) => toast.error(getApiErrorMessage(error, t("adjustFailed")))}
      />
      <StockMovementSheet
        key={historyItem?.id ?? "history-closed"}
        item={historyItem}
        open={Boolean(historyItem)}
        onOpenChange={(open) => {
          if (!open) setHistoryItem(null);
        }}
      />
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  highlight = false,
}: {
  title: string;
  value: string;
  icon: LucideIcon;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-rose-200 bg-rose-50/60 dark:border-rose-950 dark:bg-rose-950/20" : undefined}>
      <CardContent className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={`mt-1 truncate text-xl font-semibold tabular-nums font-mono ${highlight ? "text-rose-700 dark:text-rose-300" : ""}`}>
            {value}
          </p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${
          highlight ? "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300" : "bg-primary/10 text-primary"
        }`}>
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
}

function UsageReport({
  range,
  setRange,
  query,
  moneyFormatter,
  numberFormatter,
  canManage,
}: {
  range: UsageRange;
  setRange: (range: UsageRange) => void;
  query: UseQueryResult<InventoryUsageReport, Error>;
  moneyFormatter: Intl.NumberFormat;
  numberFormatter: Intl.NumberFormat;
  canManage: boolean;
}) {
  const t = useTranslations("modules.inventory");
  const report = query.data;
  const ranges: UsageRange[] = ["TODAY", "LAST_7_DAYS", "THIS_MONTH"];

  if (!canManage) return null;

  return (
    <section className="space-y-4" aria-label={t("usageReport")}>
      <div className="flex flex-wrap items-center gap-2">
        {ranges.map((value) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={range === value ? "default" : "outline"}
            aria-pressed={range === value}
            onClick={() => setRange(value)}
          >
            {t(`ranges.${value}`)}
          </Button>
        ))}
      </div>
      {query.isError ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {t("reportLoadFailed")}
        </p>
      ) : query.isPending ? (
        <div className="flex items-center justify-center py-12" role="status">
          <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : report ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <SummaryCard title={t("totalPurchaseSpend")} value={moneyFormatter.format(report.summary.totalPurchaseSpend)} icon={PackagePlus} />
            <SummaryCard title={t("totalWasteCost")} value={moneyFormatter.format(report.summary.totalWasteCost)} icon={TriangleAlert} highlight={report.summary.totalWasteCost > 0} />
          </div>
          {report.items.length ? (
            <>
              <div className="hidden overflow-x-auto rounded-xl border sm:block">
                <table className="w-full min-w-170 text-left text-sm">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">{t("itemName")}</th>
                      <th className="px-4 py-3 font-medium">{t("totalIn")}</th>
                      <th className="px-4 py-3 font-medium">{t("totalUsed")}</th>
                      <th className="px-4 py-3 font-medium">{t("totalWaste")}</th>
                      <th className="px-4 py-3 text-right font-medium">{t("wasteCost")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {report.items.map((item) => (
                      <tr key={item.itemId}>
                        <td className="px-4 py-3 font-medium">{item.itemName}</td>
                        <td className="px-4 py-3 tabular-nums">{numberFormatter.format(item.totalIn)} {t(`units.${item.unit}`)}</td>
                        <td className="px-4 py-3 tabular-nums">{numberFormatter.format(item.totalUsed)} {t(`units.${item.unit}`)}</td>
                        <td className="px-4 py-3 tabular-nums">{numberFormatter.format(item.totalWaste)} {t(`units.${item.unit}`)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{moneyFormatter.format(item.estimatedWasteCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid gap-3 sm:hidden">
                {report.items.map((item) => (
                  <Card key={item.itemId}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{item.itemName}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-3 text-sm">
                      <ReportMetric label={t("totalIn")} value={`${numberFormatter.format(item.totalIn)} ${t(`units.${item.unit}`)}`} />
                      <ReportMetric label={t("totalUsed")} value={`${numberFormatter.format(item.totalUsed)} ${t(`units.${item.unit}`)}`} />
                      <ReportMetric label={t("totalWaste")} value={`${numberFormatter.format(item.totalWaste)} ${t(`units.${item.unit}`)}`} />
                      <ReportMetric label={t("wasteCost")} value={moneyFormatter.format(item.estimatedWasteCost)} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={Boxes} title={t("reportEmptyTitle")} description={t("reportEmptyDescription")} />
          )}
        </>
      ) : null}
    </section>
  );
}

function ReportMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium tabular-nums">{value}</p>
    </div>
  );
}
