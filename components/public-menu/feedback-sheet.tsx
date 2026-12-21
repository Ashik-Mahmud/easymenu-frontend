"use client";

import { StarRating } from "@/components/shared/star-rating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { getApiErrorStatus } from "@/lib/public-menu";
import type { PublicReviewPayload } from "@/types/review.types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

type FeedbackSheetProps = {
  qrToken: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function FeedbackSheet({
  qrToken,
  open,
  onOpenChange,
}: FeedbackSheetProps) {
  const t = useTranslations("reviews");
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [comment, setComment] = useState("");

  const submitFeedback = useMutation({
    mutationFn: async () => {
      const payload: PublicReviewPayload = {
        customerName: customerName.trim() || undefined,
        overall: {
          rating,
          comment: comment.trim() || undefined,
        },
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
      onOpenChange(false);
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92dvh] w-full max-w-md gap-0 overflow-y-auto rounded-t-2xl p-0"
      >
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>{t("feedbackTitle")}</SheetTitle>
          <SheetDescription>{t("feedbackDescription")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-5 py-4">
          <div className="space-y-1">
            <Label>{t("overallExperience")}</Label>
            <StarRating
              interactive
              size="md"
              value={rating}
              onChange={setRating}
              label={t("pickRating")}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="walk-in-review-name">{t("customerName")}</Label>
            <Input
              id="walk-in-review-name"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              maxLength={80}
              autoComplete="name"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="walk-in-review-comment">{t("commentOptional")}</Label>
            <textarea
              id="walk-in-review-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={500}
              rows={3}
              className={[
                "w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm",
                "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
              ].join(" ")}
            />
          </div>
          <Button
            type="button"
            className="w-full"
            disabled={rating === 0 || submitFeedback.isPending}
            onClick={() => submitFeedback.mutate()}
          >
            {submitFeedback.isPending ? t("submitting") : t("submitReview")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
