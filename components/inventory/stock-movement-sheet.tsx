"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import type { InventoryItem, StockMovement } from "@/types/inventory.types";
import { useQuery } from "@tanstack/react-query";
import { History, LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

interface StockMovementSheetProps {
  item: InventoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StockMovementSheet({
  item,
  open,
  onOpenChange,
}: StockMovementSheetProps) {
  const t = useTranslations("modules.inventory");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const query = useQuery({
    queryKey: ["inventory-movements", item?.id, page, limit],
    enabled: open && Boolean(item?.id),
    queryFn: async () => {
      const response = await api.get<unknown>("/inventory/movements", {
        params: { inventoryItemId: item?.id, page, limit },
      });
      return normalizePaginatedResponse<StockMovement>(response.data, page, limit);
    },
  });
  const movements = query.data?.items ?? [];
  const dateFormatter = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const numberFormatter = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    maximumFractionDigits: 3,
  });
  const moneyFormatter = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-lg gap-0 overflow-y-auto p-0">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>{t("historyTitle")}</SheetTitle>
          <SheetDescription>{item?.name ?? ""}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 p-4">
          {query.isError ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {t("historyLoadFailed")}
            </p>
          ) : query.isPending ? (
            <div className="flex items-center justify-center py-10" role="status">
              <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : movements.length ? (
            <div className="space-y-3">
              {movements.map((movement) => (
                <article key={movement.id} className="rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Badge variant={movement.type === "WASTE" ? "destructive" : "secondary"}>
                      {t(`movementTypes.${movement.type}`)}
                    </Badge>
                    <time className="text-xs text-muted-foreground">
                      {dateFormatter.format(new Date(movement.createdAt))}
                    </time>
                  </div>
                  <p className="mt-3 font-medium tabular-nums">
                    {numberFormatter.format(movement.quantity)} {item ? t(`units.${item.unit}`) : ""}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("stockChange", {
                      previous: movement.previousStock,
                      next: movement.newStock,
                    })}
                  </p>
                  {movement.totalCost !== null && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("totalCost")}: {moneyFormatter.format(movement.totalCost)}
                    </p>
                  )}
                  {movement.note && (
                    <p className="mt-2 border-t pt-2 text-sm text-muted-foreground">
                      {movement.note}
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={History}
              title={t("historyEmptyTitle")}
              description={t("historyEmptyDescription")}
            />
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
        </div>
      </SheetContent>
    </Sheet>
  );
}
