import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

export function SummarySkeleton() {
  const t = useTranslations("modules.profitLoss.summary");

  return (
    <div className="space-y-5" aria-label={t("loadingSummary")} aria-busy="true">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-3 rounded-2xl border border-border/70 p-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-border/70 p-5 lg:col-span-5">
          <Skeleton className="h-5 w-36" />
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-5 w-full" />
          ))}
        </div>
        <div className="space-y-5 rounded-2xl border border-border/70 p-5 lg:col-span-7">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-5 rounded-2xl border border-border/70 p-5">
            <Skeleton className="h-5 w-36" />
            {Array.from({ length: 3 }, (_, row) => (
              <Skeleton key={row} className="h-10 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
