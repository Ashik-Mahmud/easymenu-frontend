import { Banknote } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function SalariesPage() {
  return (
    <ModulePlaceholder
      moduleKey="salaries"
      icon={<Banknote className="size-7" />}
      quickLinks={[{ href: "/dashboard/hr/staff", labelKey: "staff" }]}
    />
  );
}
