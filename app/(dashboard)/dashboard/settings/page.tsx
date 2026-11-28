import { Settings } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function HotelSettingsPage() {
  return <ModulePlaceholder moduleKey="settings" icon={<Settings className="size-7" />} />;
}
