"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { ImageLightbox } from "@/components/shared/image-lightbox";
import { MenuItemDetailModal } from "@/components/shared/menu-item-detail-modal";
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
import { Eye, ImagePlus, Pencil, Plus, Search, SearchX, Trash2, UtensilsCrossed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

interface MenuCategory { id: string; name: string }
interface MenuItem {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  preparationTime?: number | null;
  imageUrl?: string | null;
  isAvailable: boolean;
  category?: MenuCategory | null;
  categoryId?: string | null;
}
interface MenuItemValues {
  name: string;
  categoryId: string;
  price: number;
  description: string;
  preparationTime: number;
  imageUrl: string;
  isAvailable?: boolean;
}

export default function MenuItemsPage() {
  const t = useTranslations("modules.menuItems");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { isHydrated, accessToken, user } = useAuthStore();
  const canManage = user?.role === "OWNER" || user?.role === "MANAGER";
  const canToggle = canManage || user?.role === "CHEF";
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("ALL");
  const [availability, setAvailability] = useState<"ALL" | "true" | "false">("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [preview, setPreview] = useState<{ imageUrl: string; alt: string } | null>(null);
  const debouncedSearch = useDebounce(search);

  const categoriesQuery = useQuery({
    queryKey: ["menu-categories", 1, 100],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<unknown>("/menu/categories", { params: { page: 1, limit: 100 } });
      return normalizePaginatedResponse<MenuCategory>(response.data, 1, 100).items;
    },
  });
  const query = useQuery({
    queryKey: ["menu-items", page, limit, debouncedSearch, categoryId, availability],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number | boolean> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryId !== "ALL") params.categoryId = categoryId;
      if (availability !== "ALL") params.isAvailable = availability === "true";
      const response = await api.get<unknown>("/menu/items", { params });
      return normalizePaginatedResponse<MenuItem>(response.data, page, limit);
    },
  });
  const save = useMutation({
    mutationFn: ({ item, values }: { item: MenuItem | null; values: MenuItemValues }) => {
      const payload = {
        ...values,
        description: values.description.trim() || undefined,
        imageUrl: values.imageUrl || undefined,
      };
      const { isAvailable, ...rest } = payload;

      return item
        ? api.patch(`/menu/items/${item.id}`, rest)
        : api.post("/menu/items", rest);
    },
    onSuccess: () => {
      toast.success(editing ? labels("itemUpdated") : labels("itemCreated"));
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["menu-items"] });
      void queryClient.invalidateQueries({ queryKey: ["pos-menu-items"] });
    },
  });
  const availabilityMutation = useMutation({
    mutationFn: (item: MenuItem) => api.patch(`/menu/items/${item.id}/availability`, { isAvailable: !item.isAvailable }),
    onSuccess: () => {
      toast.success(labels("availabilityUpdated"));
      void queryClient.invalidateQueries({ queryKey: ["menu-items"] });
      void queryClient.invalidateQueries({ queryKey: ["pos-menu-items"] });
    },
    onError: () => toast.error(labels("availabilityUpdateFailed")),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/menu/items/${id}`),
    onSuccess: () => {
      toast.success(labels("itemDeleted"));
      void queryClient.invalidateQueries({ queryKey: ["menu-items"] });
      void queryClient.invalidateQueries({ queryKey: ["pos-menu-items"] });
    },
    onError: () => toast.error(labels("itemDeleteFailed")),
  });

  const items = query.data?.items ?? [];
  const categories = categoriesQuery?.data ?? [];
  const hasFilters = Boolean(search?.trim()) || categoryId !== "ALL" || availability !== "ALL";
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 2 });
  const fields: FormField<MenuItemValues>[] = [
    { name: "name", label: labels("name") },
    { name: "categoryId", label: labels("category"), type: "select", options: categories?.map((item) => ({ value: item.id, label: item.name })) },
    { name: "price", label: labels("price"), type: "number", step: "0.01" },
    { name: "description", label: labels("description"), type: "textarea" },
    { name: "preparationTime", label: labels("preparationTime"), type: "number" },
    { name: "isAvailable", label: labels("isAvailable"), type: "checkbox" },
    { name: "imageUrl", label: labels("image"), type: "image" },
  ];


  if(query?.isLoading || categoriesQuery?.isLoading) {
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
        {canManage && <Button type="button" onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus />{labels("addItem")}</Button>}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-8" value={search} placeholder={shared("search")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <select aria-label={labels("category")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }}>
          <option value="ALL">{labels("allCategories")}</option>
          {categories?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <select aria-label={labels("availability")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={availability} onChange={(event) => { setAvailability(event.target.value as "ALL" | "true" | "false"); setPage(1); }}>
          <option value="ALL">{labels("allAvailability")}</option>
          <option value="true">{labels("available")}</option>
          <option value="false">{labels("unavailable")}</option>
        </select>
      </div>
      {(query.isError || categoriesQuery?.isError) ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items?.map((item) => (
            <Card key={item.id} className="min-w-0">
              <CardHeader className="flex flex-row items-start gap-3">
                {item.imageUrl ? (
                  <button
                    type="button"
                    className="size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border"
                    aria-label={`${shared("imagePreview")}: ${item.name}`}
                    onClick={() => {
                      if (item.imageUrl) setPreview({ imageUrl: item.imageUrl, alt: item.name });
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt="" className="size-full object-cover" />
                  </button>
                ) : <div className="grid size-14 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><ImagePlus className="size-5" /></div>}
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate">
                    <button
                      type="button"
                      className="max-w-full cursor-pointer truncate text-left hover:text-primary"
                      onClick={() => { setSelectedItem(item); setDetailOpen(true); }}
                    >
                      {item.name}
                    </button>
                  </CardTitle>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant="outline">{item.category?.name ?? categories?.find((category) => category.id === item.categoryId)?.name ?? labels("uncategorized")}</Badge>
                    <Badge variant={item?.isAvailable ? "default" : "secondary"}>{item?.isAvailable ? labels("available") : labels("unavailable")}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-sm"><span className="font-semibold">{money.format(item.price)}</span><span className="text-muted-foreground">{labels("prepMinutes", { count: item.preparationTime ?? 0 })}</span></div>
                {item.description && <p className="line-clamp-2 text-xs text-muted-foreground">{item.description}</p>}
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`${shared("viewDetails")}: ${item.name}`}
                    onClick={() => { setSelectedItem(item); setDetailOpen(true); }}
                  >
                    <Eye />{shared("viewDetails")}
                  </Button>
                  {canToggle && <Button type="button" size="sm" variant="outline" disabled={availabilityMutation.isPending} onClick={() => availabilityMutation.mutate(item)}>{item.isAvailable ? labels("markUnavailable") : labels("markAvailable")}</Button>}
                  {canManage && <>
                    <Button type="button" size="sm" variant="outline" onClick={() => { setEditing(item); setDialogOpen(true); }}><Pencil />{shared("edit")}</Button>
                    <Button type="button" size="sm" variant="destructive" disabled={remove.isPending} onClick={() => { if (window.confirm(labels("deleteItemConfirm", { name: item.name }))) remove.mutate(item.id); }}><Trash2 />{shared("delete")}</Button>
                  </>}
                </div>
              </CardContent>
            </Card>
          ))}
          {!items?.length && (
            <EmptyState
              className="sm:col-span-2 xl:col-span-3"
              icon={hasFilters ? SearchX : UtensilsCrossed}
              title={hasFilters ? empty("noMatchesTitle") : empty("menuEmptyTitle")}
              description={hasFilters ? empty("noMatchesDescription") : empty("menuEmptyDescription")}
              action={hasFilters ? { label: empty("clearFilters"), onClick: () => { setSearch(""); setCategoryId("ALL"); setAvailability("ALL"); setPage(1); } } : undefined}
            />
          )}
        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      {canManage && (
        <FormDialog<MenuItemValues>
          key={`${editing?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={editing ? labels("editItem") : labels("addItem")}
          submitLabel={editing ? shared("save") : labels("create")}
          schema={z.object({
            name: z.string().trim().min(1, labels("required")),
            categoryId: z.string().min(1, labels("required")),
            price: z.number().positive(),
            description: z.string(),
            preparationTime: z.number().int().min(0),
            imageUrl: z.string(),
            isAvailable: z.boolean(),
          })}
          defaultValues={{
            name: editing?.name ?? "",
            categoryId: editing?.categoryId ?? editing?.category?.id ?? categories[0]?.id ?? "",
            price: editing?.price ?? 0,
            description: editing?.description ?? "",
            preparationTime: editing?.preparationTime ?? 0,
            imageUrl: editing?.imageUrl ?? "",
            isAvailable: editing?.isAvailable ?? true,
          }}
          fields={fields}
          onSubmit={(values) => save.mutateAsync({ item: editing, values }).then(() => undefined)}
          onError={() => toast.error(labels("saveFailed"))}
        />
      )}
      {selectedItem && (
        <MenuItemDetailModal
          item={{
            ...selectedItem,
            category: selectedItem.category ?? categories.find((category) => category.id === selectedItem.categoryId) ?? null,
          }}
          open={detailOpen}
          onOpenChange={setDetailOpen}
          currency="BDT"
          mode="dashboard"
          onEdit={canManage ? () => {
            setDetailOpen(false);
            setEditing(selectedItem);
            setDialogOpen(true);
          } : undefined}
          onToggleAvailability={canToggle ? () => availabilityMutation.mutate(selectedItem) : undefined}
        />
      )}
      {preview && (
        <ImageLightbox
          imageUrl={preview.imageUrl}
          alt={preview.alt}
          open={Boolean(preview)}
          onOpenChange={(open) => { if (!open) setPreview(null); }}
        />
      )}
    </div>
  );
}
