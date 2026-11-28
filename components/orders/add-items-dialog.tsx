"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, SearchX, UtensilsCrossed } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface MenuItem { id: string; name: string; price: number; isAvailable?: boolean }

export function AddItemsDialog({
  orderId,
  open,
  onOpenChange,
}: {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("liveOps");
  const empty = useTranslations("emptyState");
  const queryClient = useQueryClient();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [search, setSearch] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const debouncedSearch = useDebounce(search);
  const menuQuery = useQuery({
    queryKey: ["menu-items", "available", debouncedSearch, 1, 50],
    enabled: open && isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number | boolean> = { isAvailable: true, page: 1, limit: 50 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const response = await api.get<unknown>("/menu/items", { params });
      return normalizePaginatedResponse<MenuItem>(response.data, 1, 50).items;
    },
  });
  const items = menuQuery.data ?? [];
  const mutation = useMutation({
    mutationFn: () =>
      api.post(`/orders/${orderId}/items`, {
        items: Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([menuItemId, quantity]) => ({ menuItemId, quantity })),
      }),
    onSuccess: () => {
      toast.success(t("itemsAdded"));
      setQuantities({});
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      onOpenChange(false);
    },
    onError: () => toast.error(t("itemsAddFailed")),
  });
  const selectedCount = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-hidden sm:max-w-lg">
        <DialogHeader><DialogTitle>{t("addItems")}</DialogTitle></DialogHeader>
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchMenu")} />
        <div className="max-h-[55dvh] space-y-2 overflow-y-auto">
          {items.map((item) => {
            const quantity = quantities[item.id] ?? 0;
            return (
              <div key={item.id} className="flex items-center gap-3 rounded-lg border p-3">
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{item.price}</p></div>
                <div className="flex items-center gap-1">
                  <Button type="button" size="icon-sm" variant="outline" aria-label={t("decrease")} onClick={() => setQuantities((current) => ({ ...current, [item.id]: Math.max(0, quantity - 1) }))}><Minus /></Button>
                  <span className="w-6 text-center font-semibold">{quantity}</span>
                  <Button type="button" size="icon-sm" variant="outline" aria-label={t("increase")} onClick={() => setQuantities((current) => ({ ...current, [item.id]: quantity + 1 }))}><Plus /></Button>
                </div>
              </div>
            );
          })}
          {!items.length && (
            <EmptyState
              compact
              icon={search.trim() ? SearchX : UtensilsCrossed}
              title={search.trim() ? empty("noMatchesTitle") : empty("menuEmptyTitle")}
              description={search.trim() ? empty("noMatchesDescription") : empty("menuEmptyDescription")}
              action={search.trim() ? {
                label: empty("clearFilters"),
                onClick: () => setSearch(""),
              } : undefined}
            />
          )}
        </div>
        <DialogFooter showCloseButton>
          <Button disabled={selectedCount === 0 || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? t("adding") : t("addSelected", { count: selectedCount })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
