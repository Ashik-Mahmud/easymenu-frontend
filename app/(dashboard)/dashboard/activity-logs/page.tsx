"use client";

import { ActivityLogList } from "@/components/shared/activity-log-list";
import { useTranslations } from "next-intl";

export default function ActivityLogsPage() {
  const t = useTranslations("modules.activityLogs");
  return <ActivityLogList ownerOnly title={t("title")} description={t("description")} />;
}
