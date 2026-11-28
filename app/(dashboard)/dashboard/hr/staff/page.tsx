import { Users } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function StaffPage() {
  return (
    <ModulePlaceholder
      moduleKey="staff"
      icon={<Users className="size-7" />}
      quickLinks={[{ href: "/dashboard/hr/attendance", labelKey: "attendance" }]}
    />
  );
}
