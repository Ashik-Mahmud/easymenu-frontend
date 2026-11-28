"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home, LayoutDashboard, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("notFound");
  const router = useRouter();

  return (
    <main className="grid min-h-screen place-items-center bg-background p-5 sm:p-8">
      <div className="w-full max-w-lg rounded-2xl border border-dashed bg-card/50 px-5 py-7 text-center sm:px-8 sm:py-9">
        <Badge variant="outline" className="border-primary/20 bg-primary/5 px-3 py-1 text-primary">
          404
        </Badge>
        <EmptyState
          compact
          icon={SearchX}
          title={t("title")}
          description={t("description")}
          className="py-6"
        />
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            <ArrowLeft />
            {t("back")}
          </Button>
          <Link href="/" className={buttonVariants()}>
            <Home />
            {t("home")}
          </Link>
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            <LayoutDashboard />
            {t("dashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}
