"use client";

import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/types/pagination.types";
import { useTranslations } from "next-intl";

interface PaginationControlsProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  showLimitSelector?: boolean;
}

export function PaginationControls({
  meta,
  onPageChange,
  onLimitChange,
  showLimitSelector = true,
}: PaginationControlsProps) {
  const t = useTranslations("pagination");
  const pages = Math.max(1, meta.totalPages);
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);

  if(!meta || meta.total <= meta.limit) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        {t("showing", { from, to })} {t("of", { total: meta.total })}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
        {showLimitSelector && onLimitChange && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            {t("perPage")}
            <select
              aria-label={t("perPage")}
              className="h-8 rounded-lg border border-input bg-background px-2 text-foreground"
              value={meta.limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
            >
              {[10, 20, 50].map((limit) => <option key={limit} value={limit}>{limit}</option>)}
            </select>
          </label>
        )}
        {pages > 1 && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={meta.page <= 1}
              onClick={() => onPageChange(meta.page - 1)}
            >
              {t("previous")}
            </Button>
            <span className="min-w-20 text-center text-sm text-muted-foreground">
              {t("page", { page: meta.page, totalPages: pages })}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={meta.page >= pages}
              onClick={() => onPageChange(meta.page + 1)}
            >
              {t("next")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
