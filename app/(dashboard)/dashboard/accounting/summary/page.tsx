import { ChartNoAxesCombined } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function ProfitLossPage() {
  return (
    <ModulePlaceholder
      moduleKey="profitLoss"
      icon={<ChartNoAxesCombined className="size-7" />}
      quickLinks={[{ href: "/dashboard/accounting/expenses", labelKey: "expenses" }]}
    />
  );
}
