"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, Layers, Pencil, Plus, Search, SearchX, Tags, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}
interface CategoryValues {
  name: string;
  sortOrder: number;
  isActive?: boolean;
}

export default function CategoriesPage() {
  const t = useTranslations("modules.categories");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const queryClient = useQueryClient();
  const { isHydrated, accessToken, user } = useAuthStore();
  const canManage = user?.role === "OWNER" || user?.role === "MANAGER";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const debouncedSearch = useDebounce(search);

  const query = useQuery({
    queryKey: ["menu-categories", page, limit, debouncedSearch],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const response = await api.get<unknown>("/menu/categories", { params });
      return normalizePaginatedResponse<Category>(response.data, page, limit);
    },
  });
  const save = useMutation({
    mutationFn: ({ category, values }: { category: Category | null; values: CategoryValues }) =>
      category
        ? api.patch(`/menu/categories/${category.id}`, values)
        : api.post("/menu/categories", {
          name: values.name,
          sortOrder: values.sortOrder,
        }),
    onSuccess: () => {
      toast.success(editing ? labels("categoryUpdated") : labels("categoryCreated"));
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["menu-categories"] });
      void queryClient.invalidateQueries({ queryKey: ["menu-items"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/menu/categories/${id}`),
    onSuccess: () => {
      toast.success(labels("categoryDeleted"));
      void queryClient.invalidateQueries({ queryKey: ["menu-categories"] });
      void queryClient.invalidateQueries({ queryKey: ["menu-items"] });
    },
    onError: () => toast.error(labels("categoryDeleteFailed")),
  });

  const categories = query.data?.items ?? [];
  const fields: FormField<CategoryValues>[] = [
    { name: "name", label: labels("name") },
    { name: "sortOrder", label: labels("sortOrder"), type: "number" },
    { name: "isActive", label: labels("isActive"), type: "checkbox" },
  ];
  const categorySchema = z.object({
    name: z.string().trim().min(1, labels("required")),
    sortOrder: z.number().int().min(0),
    isActive: z.boolean(),
  });

  // loader
  if (query?.isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }


  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>
        {canManage && (
          <Button type="button" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus />{labels("addCategory")}
          </Button>
        )}
      </div>
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-8" value={search} placeholder={shared("search")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      </div>
      {query.isError ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((category) => (

            <Card
              key={category.id}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card transition-all duration-200 hover:shadow-sm",
                category.isActive
                  ? "border-border/80 hover:border-primary/40"
                  : "border-border/60 bg-muted/20 opacity-85 hover:opacity-100"
              )}
            >
              <CardHeader className="flex flex-row items-center justify-between gap-3 px-4">
                {/* Left: Icon Badge + Name & Sort Order */}
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                      category.isActive
                        ? "border-primary/20 bg-primary/10 text-primary"
                        : "border-border bg-muted text-muted-foreground"
                    )}
                  >
                    <Layers className="h-4 w-4" />
                  </div>

                  <div className="min-w-0">
                    <CardTitle className="truncate text-sm font-semibold tracking-tight sm:text-base">
                      {category.name}
                    </CardTitle>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <ArrowUpDown className="h-3 w-3" />
                      <span>{labels("sortOrderValue", { value: category.sortOrder })}</span>
                    </p>
                  </div>
                </div>

                {/* Right: Minimal Status Pill */}
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    category.isActive
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      category.isActive ? "bg-emerald-500" : "bg-zinc-400"
                    )}
                  />
                  {category.isActive ? labels("active") : labels("inactive")}
                </span>
              </CardHeader>

              {/* Clean Action Footer */}
              {canManage && (
                <CardContent className="flex items-center justify-end gap-1.5 border-t border-border/60 bg-muted/20 px-4 pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setEditing(category);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {shared("edit")}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          labels("deleteCategoryConfirm", { name: category.name })
                        )
                      ) {
                        remove.mutate(category.id);
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {shared("delete")}
                  </Button>
                </CardContent>
              )}
            </Card>
          ))}
          {!categories.length && (
            <EmptyState
              className="sm:col-span-2 xl:col-span-3"
              icon={search.trim() ? SearchX : Tags}
              title={search.trim() ? empty("noMatchesTitle") : labels("noCategories")}
              description={search.trim() ? empty("noMatchesDescription") : labels("noCategoriesDescription")}
              action={search.trim()
                ? { label: empty("clearFilters"), onClick: () => { setSearch(""); setPage(1); } }
                : canManage
                  ? { label: labels("addCategory"), onClick: () => { setEditing(null); setDialogOpen(true); }, icon: Plus }
                  : undefined}
            />
          )}
        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      {canManage && (
        <FormDialog<CategoryValues>
          key={`${editing?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={editing ? labels("editCategory") : labels("addCategory")}
          submitLabel={editing ? shared("save") : labels("create")}
          schema={categorySchema}
          defaultValues={{ name: editing?.name ?? "", sortOrder: editing?.sortOrder ?? 0, isActive: editing?.isActive ?? true }}
          fields={fields}
          onSubmit={(values) => save.mutateAsync({ category: editing, values }).then(() => undefined)}
          onError={() => toast.error(labels("saveFailed"))}
        />
      )}
    </div>
  );
}
