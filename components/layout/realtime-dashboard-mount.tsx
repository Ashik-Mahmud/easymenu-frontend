"use client";

import { useRealtimeDashboard } from "@/hooks/use-realtime-dashboard";

export function RealtimeDashboardMount() {
  useRealtimeDashboard();
  return null;
}
