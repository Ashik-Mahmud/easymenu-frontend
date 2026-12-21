"use client";

import { StarRating } from "@/components/shared/star-rating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { getApiErrorStatus } from "@/lib/public-menu";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import type {
  PublicItemReviewsResponse,
  PublicReviewPayload,
  ReviewItem,
} from "@/types/review.types";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

type ItemReviewsSectionProps = {
  qrToken: string;
  item: {
    id: string;
    averageRating?: number;
    reviewCount?: number;
  };
  open: boolean;
};

function getReviews(data?: PublicItemReviewsResponse): ReviewItem[] {
  return (data?.reviews ?? data?.items ?? []).filter(
    (review) => review.isVisible !== false,
  );
}

export function ItemReviewsSection({
  qrToken,
  item,
  open,
}: ItemReviewsSectionProps) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [comment, setComment] = useState("");
  const queryKey = ["public-item-reviews", qrToken, item.id];

  const reviewsQuery = useInfiniteQuery({
    queryKey,
    enabled: open,
    initialPageParam: 1,
    gcTime: 0,
    queryFn: async ({ pageParam }) => {
      const response = await api.get<PublicItemReviewsResponse>(
        `/public/menu/${encodeURIComponent(qrToken)}/items/${encodeURIComponent(item.id)}/reviews`,
        { params: { page: pageParam, limit: 5 } },
      );
      const normalized = normalizePaginatedResponse<ReviewItem>(
        {
          ...response.data,
          items: response.data.reviews ?? response.data.items ?? [],
        },
        pageParam,
        5,
      );
      return { ...response.data, ...normalized };
    },
    getNextPageParam: (lastPage, pages) => {
      const loadedCount = pages.reduce(
        (total, page) => total + getReviews(page).length,
        0,
      );
      const hasMoreReviews =
        lastPage.meta.totalPages > lastPage.meta.page ||
        loadedCount < lastPage.meta.total;
      return hasMoreReviews ? lastPage.meta.page + 1 : undefined;
    },
  });

  const submitReview = useMutation({
    mutationFn: async () => {
      const payload: PublicReviewPayload = {
        customerName: customerName.trim() || undefined,
        items: [
          {
            menuItemId: item.id,
            rating,
            comment: comment.trim() || undefined,
          },
        ],
      };

      await api.post(
        `/public/reviews/${encodeURIComponent(qrToken)}`,
        payload,
      );
    },
    onSuccess: () => {
      toast.success(t("submitSuccess"));
      setRating(0);
      setCustomerName("");
      setComment("");
      setFormOpen(false);
      void queryClient.resetQueries({ queryKey, exact: true });
      void queryClient.invalidateQueries({
        queryKey: ["public-menu", qrToken],
      });
    },
    onError: (error) => {
      if (getApiErrorStatus(error) === 429) {
        toast.error(t("tooManyRequests"));
        return;
      }

      toast.error(t("submitFailed"));
    },
  });

  const pages = reviewsQuery.data?.pages ?? [];
  const reviews = pages.flatMap(getReviews);
  const summary = pages[0]?.summary;
  const averageRating =
    summary?.averageRating ?? item.averageRating ?? 0;
  const reviewCount =
    summary?.reviewCount ?? item.reviewCount ?? reviews.length;

  return (
    <section className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("reviewsTitle")}</h3>
        <StarRating
          size="xs"
          average={averageRating}
          count={reviewCount}
          label={t("ratingAria", { rating: averageRating.toFixed(1) })}
        />
      </div>

      {reviewsQuery.isPending && (
        <p className="text-xs text-muted-foreground">{t("loadingReviews")}</p>
      )}
      {reviewsQuery.isError && !reviewsQuery.data && (
        <p role="alert" className="text-xs text-destructive">
          {t("reviewsLoadFailed")}
        </p>
      )}
      {!reviewsQuery.isPending &&
        !reviewsQuery.isError &&
        reviews.length === 0 && (
          <p className="text-xs text-muted-foreground">
            {t("noItemReviews")}
          </p>
        )}

      {reviews.length > 0 && (
        <div className="divide-y rounded-lg border">
          {reviews.map((review) => (
            <article key={review.id} className="space-y-2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium">
                    {review.customerName?.trim() || t("guest")}
                  </span>
                  {review.isVerified && (
                    <Badge variant="secondary" className="text-[10px]">
                      {t("verified")}
                    </Badge>
                  )}
                </div>
                <StarRating
                  size="xs"
                  average={review.rating}
                  label={t("ratingAria", { rating: review.rating })}
                />
              </div>
              {review.comment && (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {review.comment}
                </p>
              )}
              {review.ownerReply && (
                <div className="rounded-md bg-muted/60 p-2 text-xs">
                  <p className="font-medium">{t("ownerReply")}</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                    {review.ownerReply}
                  </p>
                </div>
              )}
              <time
                className="block text-[11px] text-muted-foreground"
                dateTime={review.createdAt}
              >
                {new Date(review.createdAt).toLocaleDateString(
                  locale === "bn" ? "bn-BD" : "en-US",
                  { year: "numeric", month: "short", day: "numeric" },
                )}
              </time>
            </article>
          ))}
        </div>
      )}

      {reviewsQuery.isFetchNextPageError && (
        <p role="alert" className="text-xs text-destructive">
          {t("reviewsLoadFailed")}
        </p>
      )}
      {reviewsQuery.hasNextPage && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full"
          disabled={reviewsQuery.isFetchingNextPage}
          onClick={() => void reviewsQuery.fetchNextPage()}
        >
          {reviewsQuery.isFetchingNextPage
            ? t("loadingMore")
            : t("loadMore")}
        </Button>
      )}

      {!formOpen ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setFormOpen(true)}
        >
          {t("writeReview")}
        </Button>
      ) : (
        <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
          <div className="space-y-1">
            <Label>{t("yourRating")}</Label>
            <StarRating
              interactive
              size="sm"
              value={rating}
              onChange={setRating}
              label={t("pickRating")}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`review-name-${item.id}`}>{t("customerName")}</Label>
            <Input
              id={`review-name-${item.id}`}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              maxLength={80}
              autoComplete="name"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`review-comment-${item.id}`}>{t("commentOptional")}</Label>
            <textarea
              id={`review-comment-${item.id}`}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={500}
              rows={3}
              className={[
                "w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm",
                "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
              ].join(" ")}
            />
            <p className="text-right text-xs text-muted-foreground">
              {comment.length}/500
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={rating === 0 || submitReview.isPending}
              onClick={() => submitReview.mutate()}
            >
              {submitReview.isPending ? t("submitting") : t("submitReview")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setFormOpen(false)}
            >
              {t("cancel")}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
