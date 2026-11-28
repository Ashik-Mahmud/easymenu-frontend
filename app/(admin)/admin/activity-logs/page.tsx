import { History } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function GlobalActivityLogsPage() {
  return <ModulePlaceholder moduleKey="adminActivityLogs" icon={<History className="size-7" />} />;
}
