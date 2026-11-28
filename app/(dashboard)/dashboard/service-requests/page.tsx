import { BellRing } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function ServiceRequestsPage() {
  return (
    <ModulePlaceholder
      moduleKey="serviceRequests"
      icon={<BellRing className="size-7" />}
      quickLinks={[{ href: "/dashboard/orders", labelKey: "liveOrders" }]}
    />
  );
}
