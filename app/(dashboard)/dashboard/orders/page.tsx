import { ClipboardList } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function OrdersPage() {
  return (
    <ModulePlaceholder
      moduleKey="orders"
      icon={<ClipboardList className="size-7" />}
      quickLinks={[{ href: "/dashboard/service-requests", labelKey: "serviceRequests" }]}
    />
  );
}
