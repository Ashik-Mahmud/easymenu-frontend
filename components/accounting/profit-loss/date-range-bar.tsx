"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslations } from "next-intl";

export type DateRange = "today" | "week" | "month" | "custom";

interface DateRangeBarProps {
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  dataStartDate?: string;
  dataEndDate?: string;
  locale: string;
}

function formatDate(value: string, locale: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    dateStyle: "medium",
  }).format(date);
}

export function DateRangeBar({
  range,
  onRangeChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  dataStartDate,
  dataEndDate,
  locale,
}: DateRangeBarProps) {
  const labels = useTranslations("management");
  const t = useTranslations("modules.profitLoss.summary");
  const options: DateRange[] = ["today", "week", "month", "custom"];

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        className="flex flex-wrap gap-1 rounded-full border border-border/70 bg-muted/40 p-1"
        aria-label={t("rangeLabel")}
      >
        {options.map((option) => (
          <Button
            key={option}
            type="button"
            size="sm"
            variant={range === option ? "destructive" : "ghost"}
            className="rounded-full px-3"
            aria-pressed={range === option}
            onClick={() => onRangeChange(option)}
          >
            {labels(`range.${option}`)}
          </Button>
        ))}
      </div>
      {range === "custom" && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label={t("startDate")}
            className="w-auto"
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(event) => onStartDateChange(event.target.value)}
          />
          <span className="text-sm text-muted-foreground" aria-hidden="true">–</span>
          <Input
            aria-label={t("endDate")}
            className="w-auto"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => onEndDateChange(event.target.value)}
          />
        </div>
      )}
      {dataStartDate && dataEndDate && (
        <p className="text-sm text-muted-foreground sm:ml-auto">
          {t("dateSpan", {
            start: formatDate(dataStartDate, locale),
            end: formatDate(dataEndDate, locale),
          })}
        </p>
      )}
    </div>
  );
}
