import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft, DollarSign, Gauge, TrendingDown, TrendingUp } from "lucide-react";
import { getAuthUser } from "@/lib/supabase";
import { getTransactions } from "@/lib/queries";
import {
  getVehicleById,
  getFuelLogs,
  getMaintenanceLogs,
  getRepairLogs,
  getInsurancePolicies,
  getCurrentOdometer,
  getStartOdometer,
} from "@/lib/vehicleQueries";
import {
  calcAvgMPG,
  calcTotalVehicleSpend,
  findLatestMaintenanceByType,
  isInsuranceRenewalSoon,
  daysUntil,
} from "@/lib/vehicleUtils";
import { cn, formatMiles } from "@/lib/utils";
import { Card } from "@/components/ui/Card";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import {
  DepreciationCurveChart,
  VehicleHealthGauge,
  type HealthCheckItem,
} from "@/components/vehicles/VehicleInsightsCharts";

export default async function VehicleInsightsPage({
  params,
}: {
  params: Promise<{ vehicleId: string }>;
}) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const { vehicleId } = await params;
  const vehicle = await getVehicleById(vehicleId);
  if (!vehicle || vehicle.userId !== user.id) notFound();

  const [fuelLogs, maintenanceLogs, repairLogs, insurancePolicies, currentOdometer, startOdometer, vehicleTxns] =
    await Promise.all([
      getFuelLogs(vehicle.id),
      getMaintenanceLogs(vehicle.id),
      getRepairLogs(vehicle.id),
      getInsurancePolicies(vehicle.id),
      getCurrentOdometer(vehicle.id),
      getStartOdometer(vehicle.id),
      getTransactions(user.id, undefined, undefined, { scope: "vehicle" }),
    ]);

  // #17 Profit-Per-Mile Tracker
  const totalMiles = Math.max(0, currentOdometer - startOdometer);
  const totalCost = calcTotalVehicleSpend(fuelLogs, maintenanceLogs, repairLogs, insurancePolicies);
  const totalIncome = vehicleTxns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const netProfit = totalIncome - totalCost;
  const revenuePerMile = totalMiles > 0 ? totalIncome / totalMiles : 0;
  const costPerMile = totalMiles > 0 ? totalCost / totalMiles : 0;
  const profitPerMile = totalMiles > 0 ? netProfit / totalMiles : 0;

  // #18 Vehicle Health Score (0-100)
  const latestTypes = [...new Set(maintenanceLogs.map((l) => l.type))]
    .map((type) => findLatestMaintenanceByType(maintenanceLogs, type))
    .filter((l) => l != null);

  const oilLog = latestTypes.find((l) => /oil/i.test(l.type));
  let oilPoints = 25;
  let oilStatus: HealthCheckItem["status"] = "good";
  let oilDetail = "No overdue oil change logged.";
  if (oilLog?.nextDueMiles != null) {
    const remaining = Math.round(oilLog.nextDueMiles - currentOdometer);
    if (remaining < 0) {
      oilPoints = 5;
      oilStatus = "bad";
      oilDetail = `Overdue by ${formatMiles(Math.abs(remaining))}`;
    } else if (remaining <= 500) {
      oilPoints = 15;
      oilStatus = "warn";
      oilDetail = `Due in ${formatMiles(remaining)}`;
    } else {
      oilPoints = 30;
      oilStatus = "good";
      oilDetail = `${formatMiles(remaining)} remaining`;
    }
  } else {
    oilPoints = 25;
  }

  const overdueMaint = latestTypes.filter((l) => l.nextDueDate && daysUntil(l.nextDueDate) < 0).length;
  const dueSoonMaint = latestTypes.filter(
    (l) => l.nextDueDate && daysUntil(l.nextDueDate) >= 0 && daysUntil(l.nextDueDate) <= 14
  ).length;
  const maintPoints = overdueMaint > 0 ? 5 : dueSoonMaint > 0 ? 15 : 25;
  const maintStatus: HealthCheckItem["status"] = overdueMaint > 0 ? "bad" : dueSoonMaint > 0 ? "warn" : "good";
  const maintDetail =
    overdueMaint > 0
      ? `${overdueMaint} overdue service${overdueMaint > 1 ? "s" : ""}`
      : dueSoonMaint > 0
        ? `${dueSoonMaint} due within 14 days`
        : "All logged services on track";

  const latestPolicy = insurancePolicies[0];
  let insPoints = 20;
  let insStatus: HealthCheckItem["status"] = "good";
  let insDetail = "No active policy logged.";
  if (latestPolicy) {
    const d = daysUntil(latestPolicy.renewalDate);
    if (d < 0) {
      insPoints = 0;
      insStatus = "bad";
      insDetail = "Policy renewal date passed";
    } else if (isInsuranceRenewalSoon(latestPolicy)) {
      insPoints = 15;
      insStatus = "warn";
      insDetail = `Renews in ${d} days`;
    } else {
      insPoints = 25;
      insStatus = "good";
      insDetail = `Active (${d} days until renewal)`;
    }
  }

  const avgMPG = calcAvgMPG(fuelLogs);
  const mpgPoints = avgMPG >= 25 ? 20 : avgMPG >= 18 ? 14 : avgMPG > 0 ? 10 : 16;
  const mpgStatus: HealthCheckItem["status"] = avgMPG >= 22 || avgMPG === 0 ? "good" : avgMPG >= 16 ? "warn" : "bad";
  const mpgDetail = avgMPG > 0 ? `Average ${avgMPG.toFixed(1)} MPG` : "Log full tanks to score efficiency";

  const checks: HealthCheckItem[] = [
    { label: "Oil Change Life", detail: oilDetail, status: oilStatus, points: oilPoints, maxPoints: 30 },
    { label: "Scheduled Maintenance", detail: maintDetail, status: maintStatus, points: maintPoints, maxPoints: 25 },
    { label: "Insurance Coverage", detail: insDetail, status: insStatus, points: insPoints, maxPoints: 25 },
    { label: "Fuel Efficiency (MPG)", detail: mpgDetail, status: mpgStatus, points: mpgPoints, maxPoints: 20 },
  ];
  const totalScore = checks.reduce((s, c) => s + c.points, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/vehicles/${vehicle.id}`}
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-text-primary"
          >
            <ArrowLeft className="size-3.5" />
            Back to {vehicle.nickname}
          </Link>
          <h1 className="text-xl font-semibold text-text-primary">Vehicle Insights</h1>
          <p className="text-sm text-text-muted">Profit-per-mile, health score &amp; depreciation curve.</p>
        </div>
      </div>

      {/* #17 Profit-Per-Mile Tracker */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="card-stat p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-text-muted">
            <TrendingUp className="size-4 text-emerald-500" />
            Revenue / Mile
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            <AnimatedAmount value={revenuePerMile} formatType="usd" />
          </p>
          <p className="text-xs text-text-muted">Total income: <AnimatedAmount value={totalIncome} formatType="usd" /></p>
        </Card>

        <Card className="card-stat p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-text-muted">
            <TrendingDown className="size-4 text-red-500" />
            Cost / Mile
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-red-600 dark:text-red-400">
            <AnimatedAmount value={costPerMile} formatType="usd" />
          </p>
          <p className="text-xs text-text-muted">Total spend: <AnimatedAmount value={totalCost} formatType="usd" /></p>
        </Card>

        <Card className="card-stat p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-text-muted">
            <DollarSign className="size-4 text-indigo-500" />
            Net Profit / Mile
          </div>
          <p
            className={cn(
              "mt-2 text-2xl font-semibold tabular-nums",
              profitPerMile >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
            )}
          >
            <AnimatedAmount value={profitPerMile} formatType="usd" />
          </p>
          <p className="text-xs text-text-muted">Net: <AnimatedAmount value={netProfit} formatType="usd" /></p>
        </Card>

        <Card className="card-stat p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-text-muted">
            <Gauge className="size-4 text-amber-500" />
            Tracked Miles
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-text-primary">
            <AnimatedAmount value={totalMiles} formatType="integer" /> <span className="text-sm font-normal text-text-muted">mi</span>
          </p>
          <p className="text-xs text-text-muted">Odometer: {formatMiles(currentOdometer)}</p>
        </Card>
      </div>

      {/* #18 Vehicle Health Score */}
      <ScrollReveal>
        <VehicleHealthGauge score={totalScore} checks={checks} />
      </ScrollReveal>

      {/* #19 Depreciation & Resale Curve */}
      <ScrollReveal delay={80}>
        <DepreciationCurveChart
          vehicleId={vehicle.id}
          purchasePrice={vehicle.purchasePrice}
          startOdometer={startOdometer}
          currentOdometer={currentOdometer}
        />
      </ScrollReveal>
    </div>
  );
}
