import Link from "next/link";
import { Home, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <main className="grid min-h-screen place-items-center bg-background p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <SearchX className="size-7" />
        </div>
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-2 text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("description")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonVariants()}>
            <Home className="size-4" />
            {t("home")}
          </Link>
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            {t("dashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}
