"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeDollarSign, Pencil, Plus, Search, SearchX, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";

interface SubscriptionPlan {
  id: string;
  name: string;
  description?: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  maxTables: number;
  maxStaff: number;
  includedSmsCredits: number;
  hasAnalytics: boolean;
  hasInventory: boolean;
  isActive: boolean;
}
type PlanValues = Omit<SubscriptionPlan, "id">;

export default function PlansManagementPage() {
  const t = useTranslations("modules.plans");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const { isHydrated, accessToken } = useAuthStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const debouncedSearch = useDebounce(search);
  const query = useQuery({
    queryKey: ["admin-plans", page, limit, debouncedSearch],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const response = await api.get<unknown>("/subscriptions/plans", { params });
      return normalizePaginatedResponse<SubscriptionPlan>(response.data, page, limit);
    },
  });
  const save = useMutation({
    mutationFn: ({ plan, values }: { plan: SubscriptionPlan | null; values: PlanValues }) =>
      plan ? api.patch(`/subscriptions/plans/${plan.id}`, values) : api.post("/subscriptions/plans", values),
    onSuccess: () => { toast.success(editing ? labels("planUpdated") : labels("planCreated")); setDialogOpen(false); void queryClient.invalidateQueries({ queryKey: ["admin-plans"] }); void queryClient.invalidateQueries({ queryKey: ["admin-renewal-plans"] }); void queryClient.invalidateQueries({ queryKey: ["subscriptions", "plans"] }); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/subscriptions/plans/${id}`),
    onSuccess: () => { toast.success(labels("planDeleted")); void queryClient.invalidateQueries({ queryKey: ["admin-plans"] }); void queryClient.invalidateQueries({ queryKey: ["admin-renewal-plans"] }); },
    onError: () => toast.error(labels("deleteFailed")),
  });
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 });
  const fields: FormField<PlanValues>[] = [
    { name: "name", label: labels("name") },
    { name: "description", label: labels("description"), type: "textarea" },
    { name: "monthlyPrice", label: labels("monthlyPrice"), type: "number", step: "0.01" },
    { name: "yearlyPrice", label: labels("yearlyPrice"), type: "number", step: "0.01" },
    { name: "maxTables", label: labels("maxTables"), type: "number" },
    { name: "maxStaff", label: labels("maxStaff"), type: "number" },
    { name: "includedSmsCredits", label: labels("includedSmsCredits"), type: "number" },
    { name: "hasAnalytics", label: labels("hasAnalytics"), type: "checkbox" },
    { name: "hasInventory", label: labels("hasInventory"), type: "checkbox" },
    { name: "isActive", label: labels("isActive"), type: "checkbox" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div><Button type="button" onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus />{labels("addPlan")}</Button></div>
      <div className="flex flex-wrap gap-2"><div className="relative min-w-0 flex-1 sm:max-w-sm"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={search} placeholder={shared("search")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div></div>
      {query.isError ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(query.data?.items ?? []).map((plan) => (
            <Card key={plan.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>{plan.name}</CardTitle>
                  {plan.description && <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>}
                </div>
                <Badge variant={plan.isActive ? "default" : "secondary"}>
                  {plan.isActive ? labels("active") : labels("inactive")}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm">
                  {labels("monthlyPrice")}: <strong>{money.format(plan.monthlyPrice)}</strong>
                </p>
                <p className="text-sm">
                  {labels("yearlyPrice")}: <strong>{money.format(plan.yearlyPrice)}</strong>
                </p>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{labels("maxTablesCount", { count: plan.maxTables })}</Badge>
                  <Badge variant="outline">{labels("maxStaffCount", { count: plan.maxStaff })}</Badge>
                  <Badge variant="outline">{labels("includedSmsCredits")}: {plan.includedSmsCredits ?? 0}</Badge>
                  <Badge variant={plan.hasAnalytics ? "secondary" : "outline"}>
                    {plan.hasAnalytics ? labels("hasAnalytics") : labels("noAnalytics")}
                  </Badge>
                  <Badge variant={plan.hasInventory ? "secondary" : "outline"}>
                    {plan.hasInventory ? labels("hasInventory") : labels("noInventory")}
                  </Badge>
                </div>
                <div className="flex gap-2 border-t pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(plan);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil />
                    {shared("edit")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(labels("deletePlanConfirm", { name: plan.name }))) {
                        remove.mutate(plan.id);
                      }
                    }}
                  >
                    <Trash2 />
                    {shared("delete")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {!query.data?.items.length && (
            <EmptyState
              className="sm:col-span-2 xl:col-span-3"
              icon={search.trim() ? SearchX : BadgeDollarSign}
              title={search.trim() ? empty("noMatchesTitle") : labels("noPlans")}
              description={search.trim() ? empty("noMatchesDescription") : labels("noPlansDescription")}
              action={search.trim()
                ? {
                    label: empty("clearFilters"),
                    onClick: () => {
                      setSearch("");
                      setPage(1);
                    },
                  }
                : undefined}
            />
          )}
        </div>
      )}
      {query.data && (
        <PaginationControls
          meta={{ ...query.data.meta, page, limit }}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
        />
      )}
      <FormDialog<PlanValues>
        key={`${editing?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? labels("editPlan") : labels("addPlan")}
        submitLabel={editing ? shared("save") : labels("create")}
        schema={z.object({
          name: z.string().trim().min(1, labels("required")),
          description: z.string(),
          monthlyPrice: z.number().min(0),
          yearlyPrice: z.number().min(0),
          maxTables: z.number().int().min(0),
          maxStaff: z.number().int().min(0),
          includedSmsCredits: z.number().int().min(0),
          hasAnalytics: z.boolean(),
          hasInventory: z.boolean(),
          isActive: z.boolean(),
        })}
        defaultValues={{
          name: editing?.name ?? "",
          description: editing?.description ?? "",
          monthlyPrice: editing?.monthlyPrice ?? 0,
          yearlyPrice: editing?.yearlyPrice ?? 0,
          maxTables: editing?.maxTables ?? 0,
          maxStaff: editing?.maxStaff ?? 0,
          includedSmsCredits: editing?.includedSmsCredits ?? 0,
          hasAnalytics: editing?.hasAnalytics ?? false,
          hasInventory: editing?.hasInventory ?? false,
          isActive: editing?.isActive ?? true,
        }}
        fields={fields}
        onSubmit={(values) => save.mutateAsync({ plan: editing, values }).then(() => undefined)}
        onError={() => toast.error(labels("saveFailed"))}
      />
    </div>
  );
}
