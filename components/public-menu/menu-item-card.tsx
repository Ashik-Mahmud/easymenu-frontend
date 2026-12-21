"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/shared/star-rating";
import { formatMenuPrice } from "@/lib/public-menu";
import type { PublicMenuItem } from "@/types/public-menu.types";
import { Minus, Plus, Utensils } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

interface MenuItemCardProps {
  item: PublicMenuItem;
  quantity: number;
  currency: string;
  locale: string;
  canOrder: boolean;
  onViewDetails: () => void;
  onAdd: () => void;
  onDecrement: () => void;
  onIncrement: () => void;
}

export function MenuItemCard({
  item,
  quantity,
  currency,
  locale,
  canOrder,
  onViewDetails,
  onAdd,
  onDecrement,
  onIncrement,
}: MenuItemCardProps) {
  const t = useTranslations("publicMenu");
  const reviews = useTranslations("reviews");
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  return (
    <article className="flex gap-3 rounded-xl border bg-card p-3 shadow-sm">
      <div className="min-w-0 flex-1">
        <button
          type="button"
          className="w-full cursor-pointer text-start"
          aria-label={t("viewItemDetails", { name: item.name })}
          onClick={onViewDetails}
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 font-semibold leading-snug">{item.name}</h3>
            {item.preparationTime !== null && item.preparationTime > 0 && (
              <Badge variant="secondary" className="shrink-0 text-[10px]">
                {t("prepMinutes", { minutes: item.preparationTime })}
              </Badge>
            )}
          </div>
          {item.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          )}
          {!item.isAvailable && (
            <p className="mt-1 text-xs font-medium text-muted-foreground">{t("unavailableItem")}</p>
          )}
        </button>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="font-bold tabular-nums">{formatMenuPrice(item.price, currency, locale)}</span>
            {(item.reviewCount ?? 0) > 0 && (
              <StarRating
                size="xs"
                average={item.averageRating ?? 0}
                count={item.reviewCount}
                label={reviews("ratingAria", {
                  rating: (item.averageRating ?? 0).toFixed(1),
                })}
              />
            )}
          </div>
          {quantity > 0 ? (
            <div className="flex items-center gap-1 rounded-full border bg-background p-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("decreaseQuantity", { name: item.name })}
                onClick={onDecrement}
              >
                <Minus />
              </Button>
              <span className="min-w-5 text-center text-sm font-semibold tabular-nums">{quantity}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("increaseQuantity", { name: item.name })}
                disabled={!canOrder || quantity >= 20 || !item.isAvailable}
                onClick={onIncrement}
              >
                <Plus />
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={!canOrder || !item.isAvailable}
              onClick={onAdd}
              aria-label={t("addItem", { name: item.name })}
            >
              <Plus />
              {t("add")}
            </Button>
          )}
        </div>
      </div>
      <button
        type="button"
        className="relative size-21 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-muted"
        aria-label={t("viewItemDetails", { name: item.name })}
        onClick={onViewDetails}
      >
        {item.imageUrl && failedImageUrl !== item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt=""
            className="size-full object-cover"
            loading="lazy"
            onError={() => setFailedImageUrl(item.imageUrl)}
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <Utensils className="size-6" aria-hidden="true" />
          </span>
        )}
      </button>
    </article>
  );
}
