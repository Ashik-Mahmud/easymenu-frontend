"use client";

import Link from "next/link";
import { SearchX, type LucideIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
  icon?: LucideIcon;
}

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon: Icon = SearchX,
  title,
  description,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  const ActionIcon = action?.icon;

  return (
    <div
      role="status"
      className={[
        "flex w-full flex-col items-center justify-center text-center",
        compact
          ? "gap-2 py-4"
          : "gap-3 rounded-xl border border-dashed bg-card/50 px-5 py-9 sm:px-8 sm:py-11",
        className,
      ].filter(Boolean).join(" ")}
    >
      <span className={`grid place-items-center rounded-2xl bg-primary/10 text-primary ${compact ? "size-9" : "size-11"}`}>
        <Icon className={compact ? "size-4" : "size-5"} aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && <p className="mx-auto max-w-md text-sm text-muted-foreground">{description}</p>}
      </div>
      {action?.href ? (
        <Link href={action.href} className={buttonVariants({ size: "sm" })}>
          {ActionIcon && <ActionIcon />}
          {action.label}
        </Link>
      ) : action ? (
        <Button
          type="button"
          size="sm"
          onClick={action.onClick}
          disabled={!action.onClick}
        >
          {ActionIcon && <ActionIcon />}
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
