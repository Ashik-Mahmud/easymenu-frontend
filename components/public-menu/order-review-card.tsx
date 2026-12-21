"use client";

import { StarRating } from "@/components/shared/star-rating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { getApiErrorStatus } from "@/lib/public-menu";
import type {
  PublicOrder,
  PublicOrderItem,
} from "@/types/public-menu.types";
import type { PublicReviewPayload } from "@/types/review.types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";

type OrderReviewCardProps = {
  qrToken: string;
  order: PublicOrder;
};

const EMPTY_REVIEWED_ORDERS = "[]";
const REVIEW_STORAGE_ERROR = "__review_storage_error__";
const REVIEWED_ORDERS_CHANGED = "easymenu-reviewed-orders-changed";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function getStorageKey(qrToken: string) {
  return `easymenu_reviewed_orders_${qrToken}`;
}

function subscribeToReviewedOrders(
  qrToken: string,
  onStoreChange: () => void,
) {
  const onStorageChange = (event: StorageEvent) => {
    if (event.key === getStorageKey(qrToken) || event.key === null) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", onStorageChange);
  window.addEventListener(REVIEWED_ORDERS_CHANGED, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStorageChange);
    window.removeEventListener(REVIEWED_ORDERS_CHANGED, onStoreChange);
  };
}

function getReviewedOrdersSnapshot(qrToken: string) {
  try {
    return (
      window.localStorage.getItem(getStorageKey(qrToken)) ??
      EMPTY_REVIEWED_ORDERS
    );
  } catch {
    return REVIEW_STORAGE_ERROR;
  }
}

function parseReviewedOrders(snapshot: string) {
  if (snapshot === REVIEW_STORAGE_ERROR) {
    return { ids: [], unavailable: true, invalid: false };
  }

  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (isStringArray(parsed)) {
      return { ids: parsed, unavailable: false, invalid: false };
    }
  } catch {
    return { ids: [], unavailable: false, invalid: true };
  }

  return { ids: [], unavailable: false, invalid: true };
}

function getItemReviewId(item: PublicOrderItem) {
  return item.menuItemId ?? item.id;
}

export function OrderReviewCard({ qrToken, order }: OrderReviewCardProps) {
  const t = useTranslations("reviews");
  const queryClient = useQueryClient();
  const [overallRating, setOverallRating] = useState(0);
  const [overallComment, setOverallComment] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [itemRatings, setItemRatings] = useState<Record<string, number>>({});
  const [itemComments, setItemComments] = useState<Record<string, string>>({});
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);

  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      subscribeToReviewedOrders(qrToken, onStoreChange),
    [qrToken],
  );
  const getSnapshot = useCallback(
    () => getReviewedOrdersSnapshot(qrToken),
    [qrToken],
  );
  const savedReviews = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => EMPTY_REVIEWED_ORDERS,
  );
  const reviewHistory = useMemo(
    () => parseReviewedOrders(savedReviews),
    [savedReviews],
  );
  const submitted =
    submittedOrderId === order.id || reviewHistory.ids.includes(order.id);

  const reviewedItemIds = useMemo(
    () => new Set(order.reviewedMenuItemIds ?? []),
    [order.reviewedMenuItemIds],
  );
  const pendingItems = useMemo(
    () =>
      order.items.filter(
        (item) => !reviewedItemIds.has(getItemReviewId(item)),
      ),
    [order.items, reviewedItemIds],
  );
  const needsOverallRating = order.hasOverallReview !== true;

  function rememberOrderReview() {
    setSubmittedOrderId(order.id);

    try {
      const storageKey = getStorageKey(qrToken);
      const saved = window.localStorage.getItem(storageKey);
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      const reviewedIds = isStringArray(parsed) ? parsed : [];
      if (saved && !isStringArray(parsed)) {
        toast.info(t("localReviewStorageInvalid"));
      }
      const nextIds = [...new Set([...reviewedIds, order.id])];
      window.localStorage.setItem(storageKey, JSON.stringify(nextIds));
      window.dispatchEvent(new Event(REVIEWED_ORDERS_CHANGED));
    } catch {
      toast.info(t("reviewSavedWithoutLocalStorage"));
    }
  }

  const submitReview = useMutation({
    mutationFn: async () => {
      const items = pendingItems
        .filter((item) => (itemRatings[getItemReviewId(item)] ?? 0) > 0)
        .map((item) => ({
          menuItemId: getItemReviewId(item),
          rating: itemRatings[getItemReviewId(item)],
          comment:
            itemComments[getItemReviewId(item)]?.trim() || undefined,
        }));
      const payload: PublicReviewPayload = {
        orderId: order.id,
        customerName: customerName.trim() || undefined,
        overall:
          needsOverallRating && overallRating > 0
            ? {
                rating: overallRating,
                comment: overallComment.trim() || undefined,
              }
            : undefined,
        items,
      };

      await api.post(
        `/public/reviews/${encodeURIComponent(qrToken)}`,
        payload,
      );
    },
    onSuccess: () => {
      rememberOrderReview();
      toast.success(t("submitSuccess"));
      void queryClient.invalidateQueries({
        queryKey: ["public-menu", qrToken],
      });
      void queryClient.invalidateQueries({
        queryKey: ["public-order", qrToken, order.id],
      });
    },
    onError: (error) => {
      const status = getApiErrorStatus(error);
      if (status === 409) {
        rememberOrderReview();
        toast.info(t("alreadyReviewed"));
        void queryClient.invalidateQueries({
          queryKey: ["public-order", qrToken, order.id],
        });
        return;
      }
      if (status === 429) {
        toast.error(t("tooManyRequests"));
        return;
      }

      toast.error(t("submitFailed"));
    },
  });

  if (submitted || (!needsOverallRating && pendingItems.length === 0)) {
    return (
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <p className="text-sm font-medium text-primary">
          {t("thankYouForReview")}
        </p>
      </div>
    );
  }

  const canSubmit =
    (!needsOverallRating || overallRating > 0) &&
    pendingItems.every((item) => (itemRatings[getItemReviewId(item)] ?? 0) > 0);

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      {reviewHistory.unavailable && (
        <p role="alert" className="text-xs text-muted-foreground">
          {t("localReviewStorageUnavailable")}
        </p>
      )}
      {reviewHistory.invalid && (
        <p role="alert" className="text-xs text-muted-foreground">
          {t("localReviewStorageInvalid")}
        </p>
      )}
      <div>
        <h3 className="text-sm font-semibold">{t("feedbackTitle")}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("feedbackPrompt")}
        </p>
      </div>

      {needsOverallRating && (
        <div className="space-y-2 border-b pb-4">
          <div className="space-y-1">
            <Label>{t("overallExperience")}</Label>
            <StarRating
              interactive
              size="sm"
              value={overallRating}
              onChange={setOverallRating}
              label={t("pickRating")}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`overall-review-${order.id}`}>
              {t("commentOptional")}
            </Label>
            <textarea
              id={`overall-review-${order.id}`}
              value={overallComment}
              onChange={(event) => setOverallComment(event.target.value)}
              maxLength={500}
              rows={2}
              className={[
                "w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm",
                "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
              ].join(" ")}
            />
          </div>
        </div>
      )}

      {pendingItems.map((item) => {
        const reviewId = getItemReviewId(item);

        return (
          <div key={item.id} className="space-y-2 border-b pb-4 last:border-0 last:pb-0">
            <div className="space-y-1">
              <Label>{item.name}</Label>
              <StarRating
                interactive
                size="sm"
                value={itemRatings[reviewId] ?? 0}
                onChange={(rating) =>
                  setItemRatings((current) => ({
                    ...current,
                    [reviewId]: rating,
                  }))
                }
                label={t("pickRatingForItem", { name: item.name })}
              />
            </div>
            <Input
              aria-label={t("commentForItem", { name: item.name })}
              placeholder={t("commentOptional")}
              value={itemComments[reviewId] ?? ""}
              onChange={(event) =>
                setItemComments((current) => ({
                  ...current,
                  [reviewId]: event.target.value,
                }))
              }
              maxLength={500}
            />
          </div>
        );
      })}

      <div className="space-y-2">
        <Label htmlFor={`review-customer-${order.id}`}>{t("customerName")}</Label>
        <Input
          id={`review-customer-${order.id}`}
          value={customerName}
          onChange={(event) => setCustomerName(event.target.value)}
          maxLength={80}
          autoComplete="name"
        />
      </div>

      <Button
        type="button"
        className="w-full"
        disabled={!canSubmit || submitReview.isPending}
        onClick={() => submitReview.mutate()}
      >
        {submitReview.isPending ? t("submitting") : t("submitReview")}
      </Button>
    </section>
  );
}
