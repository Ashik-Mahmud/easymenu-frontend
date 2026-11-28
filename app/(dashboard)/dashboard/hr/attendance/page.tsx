import { CalendarCheck } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function AttendancePage() {
  return (
    <ModulePlaceholder
      moduleKey="attendance"
      icon={<CalendarCheck className="size-7" />}
      quickLinks={[{ href: "/dashboard/hr/staff", labelKey: "staff" }]}
    />
  );
}
