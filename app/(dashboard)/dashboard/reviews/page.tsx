"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { StarRating } from "@/components/shared/star-rating";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import type { ReviewItem, ReviewSummary } from "@/types/review.types";
import {
  normalizePaginatedResponse,
  type PaginationMeta,
} from "@/types/pagination.types";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  BadgeCheck,
  Eye,
  EyeOff,
  MessageSquareText,
  Search,
  Star,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

const RATING_LEVELS = [5, 4, 3, 2, 1] as const;

interface DashboardReviewsResponse {
  items: ReviewItem[];
  meta: PaginationMeta;
  summary: ReviewSummary;
}

const EMPTY_SUMMARY: ReviewSummary = {
  overallRating: 0,
  totalReviews: 0,
  lowRatingCount: 0,
  verifiedCount: 0,
  ratingBreakdown: {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  },
};

function formatReviewDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ReviewsPage() {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { isHydrated, user } = useAuthStore();
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("ALL");
  const [visibility, setVisibility] = useState("ALL");
  const [verification, setVerification] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [replyTarget, setReplyTarget] = useState<ReviewItem | null>(null);
  const [replyText, setReplyText] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const canManage = user?.role === "OWNER" || user?.role === "MANAGER";
  const numberFormat = new Intl.NumberFormat(
    locale === "bn" ? "bn-BD" : "en-US",
  );

  const reviewsQuery = useQuery({
    queryKey: [
      "reviews",
      page,
      limit,
      debouncedSearch,
      rating,
      visibility,
      verification,
      startDate,
      endDate,
    ],
    enabled: isHydrated && canManage,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number | boolean> = {
        page,
        limit,
      };

      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (rating !== "ALL") params.rating = Number(rating);
      if (visibility !== "ALL") {
        params.isVisible = visibility === "VISIBLE";
      }
      if (verification !== "ALL") {
        params.isVerified = verification === "VERIFIED";
      }
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await api.get<DashboardReviewsResponse>("/reviews", {
        params,
      });
      return {
        ...normalizePaginatedResponse<ReviewItem>(
          response.data,
          page,
          limit,
        ),
        summary: response.data.summary,
      };
    },
  });

  const refreshReviews = () =>
    queryClient.invalidateQueries({ queryKey: ["reviews"] });

  const visibilityMutation = useMutation({
    mutationFn: ({
      review,
      isVisible,
    }: {
      review: ReviewItem;
      isVisible: boolean;
    }) =>
      api.patch(`/reviews/${review.id}/visibility`, { isVisible }),
    onSuccess: () => {
      toast.success(t("visibilityUpdated"));
      void refreshReviews();
    },
    onError: () => toast.error(t("visibilityFailed")),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) =>
      api.patch(`/reviews/${id}/reply`, { ownerReply: reply }),
    onSuccess: () => {
      toast.success(t("replySaved"));
      setReplyTarget(null);
      void refreshReviews();
    },
    onError: () => toast.error(t("replyFailed")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/reviews/${id}`),
    onSuccess: () => {
      toast.success(t("reviewDeleted"));
      void refreshReviews();
    },
    onError: () => toast.error(t("deleteFailed")),
  });

  const summary = reviewsQuery.data?.summary ?? EMPTY_SUMMARY;
  const reviews = reviewsQuery.data?.items ?? [];
  const hasFilters =
    Boolean(search.trim()) ||
    rating !== "ALL" ||
    visibility !== "ALL" ||
    verification !== "ALL" ||
    Boolean(startDate) ||
    Boolean(endDate);
  const verifiedPercentage =
    summary.totalReviews > 0
      ? Math.round((summary.verifiedCount / summary.totalReviews) * 100)
      : 0;

  function clearFilters() {
    setSearch("");
    setRating("ALL");
    setVisibility("ALL");
    setVerification("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  function openReplyDialog(review: ReviewItem) {
    setReplyTarget(review);
    setReplyText(review.ownerReply ?? "");
  }

  if (!isHydrated) {
    return <p className="text-sm text-muted-foreground">{t("loading")}</p>;
  }

  if (!canManage) {
    return (
      <Alert>
        <AlertTitle>{t("accessDeniedTitle")}</AlertTitle>
        <AlertDescription>{t("accessDeniedDescription")}</AlertDescription>
      </Alert>
    );
  }

  const summaryCards = [
    {
      label: t("overallRating"),
      value: summary.overallRating.toFixed(1),
      caption: t("averageRatingCaption"),
      icon: Star,
      valueClassName: "text-amber-600 dark:text-amber-400",
    },
    {
      label: t("totalReviews"),
      value: numberFormat.format(summary.totalReviews),
      caption: t("allGuestFeedback"),
      icon: MessageSquareText,
      valueClassName: "",
    },
    {
      label: t("lowRatings"),
      value: numberFormat.format(summary.lowRatingCount),
      caption: t("lowRatingCaption"),
      icon: TriangleAlert,
      valueClassName:
        summary.lowRatingCount > 0
          ? "text-rose-600 dark:text-rose-400"
          : "",
    },
    {
      label: t("verifiedOrders"),
      value: numberFormat.format(summary.verifiedCount),
      caption: t("verifiedPercentageCaption", {
        percentage: verifiedPercentage,
      }),
      icon: BadgeCheck,
      valueClassName: "text-emerald-700 dark:text-emerald-400",
    },
  ];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("dashboardDescription")}
        </p>
      </header>

      <section
        aria-label={t("summarySection")}
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <Card key={card.label}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground sm:text-sm">
                  {card.label}
                </CardTitle>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-bold tabular-nums ${card.valueClassName}`}>
                  {reviewsQuery.isPending ? "—" : card.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {card.caption}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">{t("ratingBreakdown")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {RATING_LEVELS.map((level) => {
            const count = summary.ratingBreakdown[level] ?? 0;
            const percentage =
              summary.totalReviews > 0
                ? (count / summary.totalReviews) * 100
                : 0;

            return (
              <button
                key={level}
                type="button"
                aria-pressed={rating === String(level)}
                className={[
                  "grid w-full cursor-pointer grid-cols-[2.5rem_1fr_2.5rem]",
                  "items-center gap-3 rounded-md py-1 text-left text-sm hover:bg-muted/60",
                ].join(" ")}
                onClick={() => {
                  setRating(rating === String(level) ? "ALL" : String(level));
                  setPage(1);
                }}
              >
                <span className="flex items-center gap-1">
                  {level}
                  <Star className="size-3 fill-amber-500 text-amber-500" />
                </span>
                <span
                  className="h-2 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-label={t("ratingCount", { rating: level })}
                  aria-valuemin={0}
                  aria-valuemax={summary.totalReviews}
                  aria-valuenow={count}
                >
                  <span
                    className="block h-full rounded-full bg-amber-500 transition-[width]"
                    style={{ width: `${percentage}%` }}
                  />
                </span>
                <span className="text-right tabular-nums text-muted-foreground">
                  {numberFormat.format(count)}
                </span>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="pl-8"
            />
          </div>
          <select
            aria-label={t("ratingFilter")}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
            value={rating}
            onChange={(event) => {
              setRating(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">{t("allRatings")}</option>
            {RATING_LEVELS.map((level) => (
              <option key={level} value={level}>
                {t("ratingOption", { rating: level })}
              </option>
            ))}
          </select>
          <select
            aria-label={t("visibilityFilter")}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
            value={visibility}
            onChange={(event) => {
              setVisibility(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">{t("allVisibility")}</option>
            <option value="VISIBLE">{t("visible")}</option>
            <option value="HIDDEN">{t("hidden")}</option>
          </select>
          <select
            aria-label={t("verificationFilter")}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
            value={verification}
            onChange={(event) => {
              setVerification(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">{t("allVerification")}</option>
            <option value="VERIFIED">{t("verified")}</option>
            <option value="UNVERIFIED">{t("unverified")}</option>
          </select>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <Label htmlFor="reviews-start-date">{t("startDate")}</Label>
            <Input
              id="reviews-start-date"
              type="date"
              value={startDate}
              onChange={(event) => {
                setStartDate(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="reviews-end-date">{t("endDate")}</Label>
            <Input
              id="reviews-end-date"
              type="date"
              value={endDate}
              onChange={(event) => {
                setEndDate(event.target.value);
                setPage(1);
              }}
            />
          </div>
          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              className="sm:ml-auto"
              onClick={clearFilters}
            >
              {t("clearFilters")}
            </Button>
          )}
        </div>
      </section>

      {reviewsQuery.isError && (
        <Alert variant="destructive">
          <AlertTitle>{t("reviewsLoadFailed")}</AlertTitle>
          <AlertDescription>{t("tryAgainLater")}</AlertDescription>
        </Alert>
      )}

      {reviewsQuery.isPending ? (
        <div className="space-y-3" aria-label={t("loading")}>
          <div className="h-32 animate-pulse rounded-xl bg-muted" />
          <div className="h-32 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => {
            const visible = review.isVisible !== false;

            return (
              <Card key={review.id}>
                <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRating
                        size="sm"
                        average={review.rating}
                        label={t("ratingAria", {
                          rating: review.rating.toFixed(1),
                        })}
                      />
                      {review.isVerified && (
                        <Badge variant="secondary">
                          <BadgeCheck />
                          {t("verified")}
                        </Badge>
                      )}
                      {!visible && (
                        <Badge variant="outline">{t("hiddenBadge")}</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {review.menuItem ? (
                        <Badge variant="outline">{review.menuItem.name}</Badge>
                      ) : (
                        <Badge variant="outline">{t("overallFeedback")}</Badge>
                      )}
                      {review.table?.name && (
                        <span>
                          {t("tableLabel")}: {review.table.name}
                        </span>
                      )}
                      {review.order?.invoiceNumber && (
                        <span>
                          {t("invoiceLabel")}: {review.order.invoiceNumber}
                        </span>
                      )}
                    </div>
                  </div>
                  <time
                    className="text-xs text-muted-foreground"
                    dateTime={review.createdAt}
                  >
                    {formatReviewDate(review.createdAt, locale)}
                  </time>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium">
                      {review.customerName?.trim() || t("guest")}
                    </span>
                    {!review.isVerified && (
                      <span className="text-xs text-muted-foreground">
                        {t("unverified")}
                      </span>
                    )}
                  </div>
                  {review.comment && (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">
                      {review.comment}
                    </p>
                  )}
                  {review.ownerReply && (
                    <div className="rounded-lg bg-muted/60 p-3">
                      <p className="text-xs font-semibold">{t("ownerReply")}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                        {review.ownerReply}
                      </p>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={visibilityMutation.isPending}
                      onClick={() =>
                        visibilityMutation.mutate({
                          review,
                          isVisible: !visible,
                        })
                      }
                    >
                      {visible ? <EyeOff /> : <Eye />}
                      {visible ? t("hide") : t("show")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openReplyDialog(review)}
                    >
                      <MessageSquareText />
                      {review.ownerReply ? t("editReply") : t("reply")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (window.confirm(t("deleteConfirm"))) {
                          deleteMutation.mutate(review.id);
                        }
                      }}
                    >
                      <Trash2 />
                      {t("delete")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {!reviewsQuery.isError && !reviews.length && (
            <EmptyState
              icon={MessageSquareText}
              title={hasFilters ? t("noResultsTitle") : t("emptyTitle")}
              description={
                hasFilters ? t("noResultsDescription") : t("emptyDescription")
              }
              action={
                hasFilters
                  ? { label: t("clearFilters"), onClick: clearFilters }
                  : undefined
              }
            />
          )}
        </div>
      )}

      {reviewsQuery.data && (
        <PaginationControls
          meta={{ ...reviewsQuery.data.meta, page, limit }}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
        />
      )}

      <Dialog
        open={Boolean(replyTarget)}
        onOpenChange={(open) => {
          if (!open) setReplyTarget(null);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {replyTarget?.ownerReply ? t("editReply") : t("reply")}
          </DialogTitle>
          <div className="space-y-2">
            <Label htmlFor="review-owner-reply">{t("replyLabel")}</Label>
            <textarea
              id="review-owner-reply"
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder={t("replyPlaceholder")}
              maxLength={2000}
              rows={5}
              className={[
                "w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm",
                "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
              ].join(" ")}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReplyTarget(null)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={!replyTarget || replyMutation.isPending}
              onClick={() => {
                if (!replyTarget) return;
                replyMutation.mutate({
                  id: replyTarget.id,
                  reply: replyText.trim(),
                });
              }}
            >
              {replyMutation.isPending ? t("saving") : t("saveReply")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
