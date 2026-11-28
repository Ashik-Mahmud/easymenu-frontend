import { Tags } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function CategoriesPage() {
  return (
    <ModulePlaceholder
      moduleKey="categories"
      icon={<Tags className="size-7" />}
      quickLinks={[{ href: "/dashboard/menu/items", labelKey: "menuItems" }]}
    />
  );
}
