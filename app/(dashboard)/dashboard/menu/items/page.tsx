import { Utensils } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function MenuItemsPage() {
  return (
    <ModulePlaceholder
      moduleKey="menuItems"
      icon={<Utensils className="size-7" />}
      quickLinks={[{ href: "/dashboard/menu/categories", labelKey: "categories" }]}
    />
  );
}
