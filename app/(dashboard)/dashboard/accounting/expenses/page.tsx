"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, ReceiptText, Search, SearchX, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  note?: string | null;
}
interface ExpenseValues {
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  note: string;
}

const categories = ["Groceries", "Utility", "Rent", "Other"] as const;

export default function ExpensesPage() {
  const t = useTranslations("modules.expenses");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { isHydrated, accessToken, user } = useAuthStore();
  const canManage = user?.role === "OWNER" || user?.role === "MANAGER";
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const debouncedSearch = useDebounce(search);

  const query = useQuery({
    queryKey: ["accounting-expenses", page, limit, debouncedSearch, category, startDate, endDate],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (category !== "ALL") params.category = category;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const response = await api.get<unknown>("/accounting/expenses", { params });
      return normalizePaginatedResponse<Expense>(response.data, page, limit);
    },
  });
  const save = useMutation({
    mutationFn: ({ expense, values }: { expense: Expense | null; values: ExpenseValues }) =>
      expense ? api.patch(`/accounting/expenses/${expense.id}`, values) : api.post("/accounting/expenses", values),
    onSuccess: () => {
      toast.success(editing ? labels("expenseUpdated") : labels("expenseCreated"));
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["accounting-expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["accounting-summary"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/accounting/expenses/${id}`),
    onSuccess: () => {
      toast.success(labels("expenseDeleted"));
      void queryClient.invalidateQueries({ queryKey: ["accounting-expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["accounting-summary"] });
    },
    onError: () => toast.error(labels("expenseDeleteFailed")),
  });

  const records = query.data?.items ?? [];
  const hasFilters = Boolean(search.trim() || category !== "ALL" || startDate || endDate);
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 2 });
  const fields: FormField<ExpenseValues>[] = [
    { name: "title", label: labels("title") },
    { name: "category", label: labels("category"), type: "select", options: categories.map((value) => ({ value, label: labels(`expenseCategory.${value}`) })) },
    { name: "amount", label: labels("amount"), type: "number", step: "0.01" },
    { name: "expenseDate", label: labels("expenseDate"), type: "date" },
    { name: "note", label: labels("note"), type: "textarea" },
  ];

  if (query?.isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
          <p className="text-sm text-muted-foreground">{shared("loading")}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>
        {canManage && <Button type="button" onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus />{labels("addExpense")}</Button>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={search} placeholder={shared("search")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div>
        <select aria-label={labels("category")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
          <option value="ALL">{labels("allCategories")}</option>
          {categories.map((value) => <option key={value} value={value}>{labels(`expenseCategory.${value}`)}</option>)}
        </select>
        <Input aria-label={labels("startDate")} type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setPage(1); }} />
        <Input aria-label={labels("endDate")} type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); setPage(1); }} />
      </div>
      {query.isError ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {records.map((expense) => (
            <Card key={expense.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div className="min-w-0"><CardTitle className="truncate">{expense.title}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(expense.expenseDate))}</p></div>
                <Badge variant="outline">{expense.category !== 'Inventory / Market' ? labels(`expenseCategory.${expense.category}`) : expense.category}</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-lg font-semibold font-mono">{money.format(expense.amount)}</p>
                {expense.note && <p className="line-clamp-2 text-sm text-muted-foreground">{expense.note}</p>}
                {canManage && <div className="flex gap-2 border-t pt-3">
                  <Button type="button" size="sm" variant="outline" onClick={() => { setEditing(expense); setDialogOpen(true); }}><Pencil />{shared("edit")}</Button>
                  <Button type="button" size="sm" variant="destructive" disabled={remove.isPending} onClick={() => { if (window.confirm(labels("deleteExpenseConfirm", { name: expense.title }))) remove.mutate(expense.id); }}><Trash2 />{shared("delete")}</Button>
                </div>}
              </CardContent>
            </Card>
          ))}
          {!records.length && <EmptyState className="md:col-span-2 xl:col-span-3" icon={hasFilters ? SearchX : ReceiptText} title={hasFilters ? empty("noMatchesTitle") : labels("noExpenses")} description={hasFilters ? empty("noMatchesDescription") : labels("noExpensesDescription")} action={hasFilters ? { label: empty("clearFilters"), onClick: () => { setSearch(""); setCategory("ALL"); setStartDate(""); setEndDate(""); setPage(1); } } : undefined} />}
        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      {canManage && (
        <FormDialog<ExpenseValues>
          key={`${editing?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={editing ? labels("editExpense") : labels("addExpense")}
          submitLabel={editing ? shared("save") : labels("create")}
          schema={z.object({
            title: z.string().trim().min(1, labels("required")),
            category: z.string().min(1, labels("required")),
            amount: z.number().positive(),
            expenseDate: z.string().min(1, labels("required")),
            note: z.string(),
          })}
          defaultValues={{ title: editing?.title ?? "", category: editing?.category ?? "Groceries", amount: editing?.amount ?? 0, expenseDate: editing?.expenseDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10), note: editing?.note ?? "" }}
          fields={fields}
          onSubmit={(values) => save.mutateAsync({ expense: editing, values }).then(() => undefined)}
          onError={() => toast.error(labels("saveFailed"))}
        />
      )}
    </div>
  );
}
