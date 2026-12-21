"use client";

import dynamic from "next/dynamic";
import { Card } from "@/components/ui/Card";

function ChartSkeleton() {
  return <Card className="h-[348px] animate-pulse p-5" />;
}

export const LazyMonthlyChart = dynamic(
  () => import("@/components/MonthlyChart").then((m) => m.MonthlyChart),
  { ssr: false, loading: ChartSkeleton }
);

export const LazySpendingDonutChart = dynamic(
  () => import("@/components/analytics/SpendingDonutChart").then((m) => m.SpendingDonutChart),
  { ssr: false, loading: ChartSkeleton }
);

export const LazyNetWorthHistoryChart = dynamic(
  () => import("@/components/dashboard/NetWorthHistoryChart").then((m) => m.NetWorthHistoryChart),
  { ssr: false, loading: ChartSkeleton }
);
