"use client";

import { ActivityLogList } from "@/components/shared/activity-log-list";
import { useTranslations } from "next-intl";

export default function GlobalActivityLogsPage() {
  const t = useTranslations("modules.adminActivityLogs");
  return <ActivityLogList global title={t("title")} description={t("description")} />;
}
