import { Receipt } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function ExpensesPage() {
  return (
    <ModulePlaceholder
      moduleKey="expenses"
      icon={<Receipt className="size-7" />}
      quickLinks={[{ href: "/dashboard/accounting/summary", labelKey: "profitLoss" }]}
    />
  );
}
