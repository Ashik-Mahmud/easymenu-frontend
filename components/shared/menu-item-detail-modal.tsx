"use client";

import { ImageLightbox } from "@/components/shared/image-lightbox";
import { ItemReviewsSection } from "@/components/public-menu/item-reviews-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import {
  Clock3,
  ImageOff,
  Minus,
  Plus,
  X,
  ZoomIn,
} from "lucide-react";

export interface MenuItemDetail {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  preparationTime?: number | null;
  isAvailable?: boolean;
  averageRating?: number;
  reviewCount?: number;
  category?: { name: string } | null;
}

type MenuItemDetailModalProps = {
  item: MenuItemDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currency?: string;
  mode: "public" | "dashboard" | "pos";
  canOrder?: boolean;
  qrToken?: string;
  quantityInCart?: number;
  onAddToCart?: () => void;
  onUpdateQuantity?: (quantity: number) => void;
  onEdit?: () => void;
  onToggleAvailability?: () => void;
};

export function MenuItemDetailModal({
  item,
  open,
  onOpenChange,
  currency = "৳",
  mode,
  canOrder = false,
  qrToken,
  quantityInCart = 0,
  onAddToCart,
  onUpdateQuantity,
  onEdit,
  onToggleAvailability,
}: MenuItemDetailModalProps) {
  const t = useTranslations("shared");
  const locale = useLocale();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const isAvailable = item.isAvailable !== false;
  const quantity = Math.min(Math.max(Math.floor(quantityInCart), 0), 20);
  const price = /^[A-Z]{3}$/.test(currency)
    ? new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(item.price)
    : `${currency}${new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
        maximumFractionDigits: 2,
      }).format(item.price)}`;

  function closeDetail(nextOpen: boolean) {
    if (!nextOpen) setLightboxOpen(false);
    onOpenChange(nextOpen);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={closeDetail}>
        <DialogContent
          showCloseButton={false}
          className="fixed top-auto bottom-0 left-0 max-h-[92dvh] w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-y-auto rounded-t-2xl border bg-background p-0 text-foreground sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[90dvh] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
        >
          <DialogTitle className="sr-only">{item.name}</DialogTitle>
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted sm:h-64 sm:aspect-auto">
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label={t("closePreview")}
              className="absolute top-3 right-3 z-10 bg-background/85 shadow-sm backdrop-blur"
              onClick={() => closeDetail(false)}
            >
              <X />
            </Button>
            {item.imageUrl && failedImageUrl !== item.imageUrl ? (
              <>
                <button
                  type="button"
                  className="absolute inset-0 h-full w-full cursor-zoom-in"
                  aria-label={t("tapToZoom")}
                  onClick={() => setLightboxOpen(true)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                    onError={() => setFailedImageUrl(item.imageUrl ?? null)}
                  />
                </button>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  aria-label={t("tapToZoom")}
                  className="absolute right-3 bottom-3 z-10 bg-background/85 shadow-sm backdrop-blur"
                  onClick={() => setLightboxOpen(true)}
                >
                  <ZoomIn />
                </Button>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <ImageOff className="size-8" aria-hidden="true" />
                {item.imageUrl && <span>{t("imageLoadError")}</span>}
              </div>
            )}
          </div>

          <div className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-semibold leading-tight">{item.name}</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.category?.name && (
                    <Badge variant="secondary">{item.category.name}</Badge>
                  )}
                  <Badge variant={isAvailable ? "outline" : "secondary"}>
                    {isAvailable ? t("available") : t("outOfStock")}
                  </Badge>
                  {item.preparationTime != null && item.preparationTime > 0 && (
                    <Badge variant="outline">
                      <Clock3 aria-hidden="true" />
                      {t("preparationTime", { minutes: item.preparationTime })}
                    </Badge>
                  )}
                </div>
              </div>
              <p className="shrink-0 text-lg font-bold tabular-nums">{price}</p>
            </div>

            {item.description && (
              <section className="space-y-1.5">
                <h3 className="text-sm font-medium">{t("fullDescription")}</h3>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </section>
            )}

            {mode === "public" && qrToken && (
              <ItemReviewsSection
                qrToken={qrToken}
                item={item}
                open={open}
              />
            )}

            {mode === "public" && (
              <div className="border-t pt-4">
                {!canOrder ? (
                  <p className="text-center text-sm text-muted-foreground">
                    {t("askWaiterToUnlock")}
                  </p>
                ) : isAvailable && quantity > 0 ? (
                  <div className="flex items-center justify-center gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t("decreaseQuantity")}
                      onClick={() => onUpdateQuantity?.(quantity - 1)}
                    >
                      <Minus />
                    </Button>
                    <span className="min-w-6 text-center font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t("increaseQuantity")}
                      disabled={quantity >= 20}
                      onClick={() => onUpdateQuantity?.(quantity + 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                ) : isAvailable ? (
                  <Button
                    type="button"
                    className="w-full"
                    onClick={onAddToCart}
                  >
                    <Plus />
                    {t("addToCart")}
                  </Button>
                ) : null}
              </div>
            )}

            {mode === "pos" && (
              <div className="border-t pt-4">
                {quantity > 0 ? (
                  <div className="flex items-center justify-center gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t("decreaseQuantity")}
                      onClick={() => onUpdateQuantity?.(quantity - 1)}
                    >
                      <Minus />
                    </Button>
                    <span className="min-w-6 text-center font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t("increaseQuantity")}
                      disabled={quantity >= 20 || !isAvailable}
                      onClick={() => onUpdateQuantity?.(quantity + 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    className="w-full"
                    disabled={!isAvailable}
                    onClick={onAddToCart}
                  >
                    <Plus />
                    {t("addToOrder")}
                  </Button>
                )}
              </div>
            )}

            {mode === "dashboard" &&
              (onEdit || onToggleAvailability) && (
                <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                  {onToggleAvailability && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onToggleAvailability}
                    >
                      {isAvailable ? t("markUnavailable") : t("markAvailable")}
                    </Button>
                  )}
                  {onEdit && (
                    <Button type="button" onClick={onEdit}>
                      {t("edit")}
                    </Button>
                  )}
                </div>
              )}
          </div>
        </DialogContent>
      </Dialog>
      {item.imageUrl && (
        <ImageLightbox
          imageUrl={item.imageUrl}
          alt={item.name}
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
        />
      )}
    </>
  );
}
