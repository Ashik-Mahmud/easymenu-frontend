"use client";

import { Star } from "lucide-react";
import { useState } from "react";

type StarRatingProps = {
  size?: "xs" | "sm" | "md";
  average?: number;
  count?: number;
  interactive?: boolean;
  value?: number;
  onChange?: (rating: number) => void;
  label: string;
};

const starSizes = {
  xs: "size-3",
  sm: "size-4",
  md: "size-7",
};

const pickerSizes = {
  xs: "size-7",
  sm: "size-9",
  md: "size-11",
};

export function StarRating({
  size = "sm",
  average,
  count,
  interactive = false,
  value = 0,
  onChange,
  label,
}: StarRatingProps) {
  const [hoveredRating, setHoveredRating] = useState(0);
  const rating = interactive ? value : average ?? value;
  const filledStars = Math.round(interactive ? hoveredRating || value : rating);

  if (interactive) {
    return (
      <div
        role="group"
        aria-label={label}
        className="inline-flex items-center gap-0.5"
        onMouseLeave={() => setHoveredRating(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={[
              `grid ${pickerSizes[size]} cursor-pointer place-items-center rounded-md`,
              "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              star <= filledStars
                ? "text-amber-500"
                : "text-muted-foreground/40 hover:text-amber-400",
            ].join(" ")}
            aria-label={`${label}: ${star}`}
            aria-pressed={value === star}
            onMouseEnter={() => setHoveredRating(star)}
            onFocus={() => setHoveredRating(star)}
            onBlur={() => setHoveredRating(0)}
            onClick={() => onChange?.(star)}
          >
            <Star
              className={starSizes[size]}
              fill={star <= filledStars ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      className="inline-flex items-center gap-1.5"
    >
      <span className="inline-flex items-center gap-0.5 text-amber-500">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={starSizes[size]}
            fill={star <= filledStars ? "currentColor" : "none"}
            aria-hidden="true"
          />
        ))}
      </span>
      {average !== undefined && (
        <span className="text-xs font-medium tabular-nums text-foreground">
          {average.toFixed(1)}
          {count !== undefined && (
            <span className="ml-1 font-normal text-muted-foreground">
              ({count})
            </span>
          )}
        </span>
      )}
    </span>
  );
}
