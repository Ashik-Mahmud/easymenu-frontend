import { QrCode } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PublicMenuPage({
  params,
}: {
  params: Promise<{ qrToken: string }>;
}) {
  const { qrToken } = await params;
  const t = await getTranslations("publicMenu");

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
            <QrCode className="size-7" />
          </div>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("tokenLabel")}</p>
          <code className="block break-all rounded-lg bg-muted px-4 py-3 text-sm">{qrToken}</code>
          <p className="text-xs text-muted-foreground">{t("placeholder")}</p>
        </CardContent>
      </Card>
    </main>
  );
}
