import { CreditCard } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function PosPage() {
  return (
    <ModulePlaceholder
      moduleKey="pos"
      icon={<CreditCard className="size-7" />}
      quickLinks={[{ href: "/dashboard/orders", labelKey: "liveOrders" }]}
    />
  );
}
