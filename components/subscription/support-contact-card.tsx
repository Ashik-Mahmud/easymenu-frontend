"use client";

import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@/components/ui/button";
import { Check, Copy, Headphones, Mail, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const SUPPORT_PHONE = "+8801610849175";
const SUPPORT_EMAIL = "ashikmamud187@gmail.com";
const EMAIL_SUBJECT = "EasyMenu Subscription Support";

export function SupportContactCard() {
  const t = useTranslations("subscriptionPage");
  const hotelName = useAuthStore((state) => state.hotel?.name?.trim());
  const [copied, setCopied] = useState<"phone" | "email" | null>(null);
  const resetCopiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const whatsappMessage = `Hello, I need help extending or renewing the subscription${hotelName ? ` for ${hotelName}` : ""}. Could you please assist me?`;
  const whatsappUrl = `https://wa.me/${SUPPORT_PHONE.replace(/\D/g, "")}?${new URLSearchParams({ text: whatsappMessage })}`;
  const emailUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(EMAIL_SUBJECT)}`;

  useEffect(() => () => {
    if (resetCopiedTimer.current) clearTimeout(resetCopiedTimer.current);
  }, []);

  const copyToClipboard = async (value: string, field: "phone" | "email") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(field);
      if (resetCopiedTimer.current) clearTimeout(resetCopiedTimer.current);
      resetCopiedTimer.current = setTimeout(() => setCopied(null), 1500);
      toast.success(t("copyToast"));
    } catch {
      toast.error(t("copyError"));
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card">
      <header className="flex items-start gap-3 p-4 sm:p-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-muted/50 text-muted-foreground">
          <Headphones aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{t("supportTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("supportDescription")}</p>
        </div>
      </header>
      <div className="border-t border-border/70" />
      <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/70 p-3">
          <div className="flex min-w-0 items-center gap-3">
            <MessageCircle aria-hidden="true" className="size-4 shrink-0 text-emerald-600 dark:text-emerald-500" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t("whatsappLabel")}</p>
              <p className="tabular-nums text-sm font-medium">{SUPPORT_PHONE}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-2.5 text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t("whatsappAction")}
            </a>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={t("copyWhatsApp")}
              onClick={() => void copyToClipboard(SUPPORT_PHONE, "phone")}
            >
              {copied === "phone" ? <Check className="text-emerald-600" /> : <Copy />}
            </Button>
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/70 p-3">
          <div className="flex min-w-0 items-center gap-3">
            <Mail aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t("emailLabel")}</p>
              <p className="break-all text-sm font-medium">{SUPPORT_EMAIL}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <a
              href={emailUrl}
              className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-2.5 text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t("emailAction")}
            </a>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={t("copyEmail")}
              onClick={() => void copyToClipboard(SUPPORT_EMAIL, "email")}
            >
              {copied === "email" ? <Check className="text-emerald-600" /> : <Copy />}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
