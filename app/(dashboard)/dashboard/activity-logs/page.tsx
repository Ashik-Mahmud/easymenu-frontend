import { History } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function ActivityLogsPage() {
  return <ModulePlaceholder moduleKey="activityLogs" icon={<History className="size-7" />} />;
}
