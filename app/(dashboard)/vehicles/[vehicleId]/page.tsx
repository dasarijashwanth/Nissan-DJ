import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { Fuel, Wrench, Hammer, Shield, MapPin, AlertTriangle, Inbox, BarChart3 } from "lucide-react";
import { getAuthUser } from "@/lib/supabase";
import {
  getVehicleById,
  getFuelLogs,
  getMaintenanceLogs,
  getRepairLogs,
  getOdometerLogs,
  getInsurancePolicies,
  getCurrentOdometer,
  getStartOdometer,
  getRecentActivity,
} from "@/lib/vehicleQueries";
import {
  calcAvgMPG,
  calcCostPerMile,
  calcTotalVehicleSpend,
  calcMonthVehicleCost,
  isMaintenanceDueSoon,
  isInsuranceRenewalSoon,
  findLatestMaintenanceByType,
  daysUntil,
} from "@/lib/vehicleUtils";
import { formatCurrency, formatDate, formatMiles, cn, nowInAppTimezone } from "@/lib/utils";
import { Card } from "@/components/ui/Card";
import { VehicleHeroCard } from "@/components/vehicles/VehicleHeroCard";
import { CarStatsRow } from "@/components/vehicles/CarStatsRow";
import { QuickLogButtons } from "@/components/vehicles/QuickLogButtons";
import { OdometerChart } from "@/components/vehicles/OdometerChart";
import { DailyOdometerWidget } from "@/components/vehicles/DailyOdometerWidget";
import { EveningOdometerReminder } from "@/components/vehicles/EveningOdometerReminder";
import { CalendarReminderButton } from "@/components/vehicles/CalendarReminderButton";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { VehicleEquityCard } from "@/components/vehicles/VehicleEquityCard";

const ACTIVITY_ICON = { fuel: Fuel, maintenance: Wrench, repair: Hammer } as const;

export default async function VehiclePage({
  params,
  searchParams,
}: {
  params: Promise<{ vehicleId: string }>;
  searchParams: Promise<{ welcome?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const { vehicleId } = await params;
  const { welcome } = await searchParams;
  const vehicle = await getVehicleById(vehicleId);
  if (!vehicle || vehicle.userId !== user.id) notFound();

  const [fuelLogs, maintenanceLogs, repairLogs, odometerLogs, insurancePolicies, currentOdometer, startOdometer, activity] =
    await Promise.all([
      getFuelLogs(vehicle.id),
      getMaintenanceLogs(vehicle.id),
      getRepairLogs(vehicle.id),
      getOdometerLogs(vehicle.id),
      getInsurancePolicies(vehicle.id),
      getCurrentOdometer(vehicle.id),
      getStartOdometer(vehicle.id),
      getRecentActivity(vehicle.id, 8),
    ]);

  const totalSpend = calcTotalVehicleSpend(fuelLogs, maintenanceLogs, repairLogs, insurancePolicies);
  const costPerMile = calcCostPerMile(totalSpend, startOdometer, currentOdometer);
  const avgMPG = calcAvgMPG(fuelLogs);
  const monthCost = calcMonthVehicleCost(fuelLogs, maintenanceLogs, repairLogs, insurancePolicies, nowInAppTimezone());

  // Only the latest log of each type — an older log's due date/mileage goes stale once a newer
  // one of the same type exists, so it shouldn't keep showing as a reminder forever.
  const latestMaintenanceByType = [...new Set(maintenanceLogs.map((l) => l.type))]
    .map((type) => findLatestMaintenanceByType(maintenanceLogs, type))
    .filter((l) => l != null);
  const dueMaintenance = latestMaintenanceByType.filter((l) => isMaintenanceDueSoon(l, currentOdometer));
  const dueInsurance = insurancePolicies.filter((p) => isInsuranceRenewalSoon(p));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-text-primary">{vehicle.nickname}</h1>
        <p className="text-sm text-text-muted">Everything about your car, in one place.</p>
      </div>

      <EveningOdometerReminder vehicleId={vehicle.id} />

      {welcome && (
        <Card className="border-amber-500/30 bg-amber-500/10 p-4">
          <p className="text-sm text-amber-800 dark:text-amber-300">
            🎉 <span className="font-medium">{vehicle.nickname}</span> added! Start by logging today&apos;s odometer.
          </p>
        </Card>
      )}

      <VehicleHeroCard vehicle={vehicle} currentOdometer={currentOdometer} />

      <DailyOdometerWidget vehicleId={vehicle.id} />

      <div className="flex flex-wrap gap-2">
        {[
          { href: `/vehicles/${vehicle.id}/fuel`, label: "Fuel", icon: Fuel },
          { href: `/vehicles/${vehicle.id}/maintenance`, label: "Maintenance", icon: Wrench },
          { href: `/vehicles/${vehicle.id}/repairs`, label: "Repairs", icon: Hammer },
          { href: `/vehicles/${vehicle.id}/insurance`, label: "Insurance", icon: Shield },
          { href: `/vehicles/${vehicle.id}/mileage`, label: "Mileage", icon: MapPin },
          { href: `/vehicles/${vehicle.id}/insights`, label: "Insights", icon: BarChart3 },
        ].map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-surface-card px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:border-amber-300 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-400"
          >
            <tab.icon className="size-3.5 text-amber-500" />
            {tab.label}
          </Link>
        ))}
      </div>

      <ScrollReveal>
        <CarStatsRow
          totalSpend={totalSpend}
          costPerMile={costPerMile}
          totalMiles={Math.max(0, currentOdometer - startOdometer)}
          avgMPG={avgMPG}
          monthCost={monthCost}
        />
      </ScrollReveal>

      <QuickLogButtons vehicleId={vehicle.id} currentOdometer={currentOdometer} />

      {(dueMaintenance.length > 0 || dueInsurance.length > 0) && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-text-secondary">Upcoming Reminders</p>
          {dueMaintenance.map((l) => (
            <Card key={l.id} className="flex flex-wrap items-center gap-3 border-amber-500/30 bg-amber-500/10 p-4">
              <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-sm text-amber-800 dark:text-amber-300">
                <span className="font-medium">{l.type}</span> due{" "}
                {l.nextDueDate ? `by ${formatDate(l.nextDueDate)}` : ""}
                {l.nextDueMiles ? ` at ${formatMiles(l.nextDueMiles)}` : ""}
              </p>
              {l.nextDueDate && (
                <CalendarReminderButton
                  title={`${vehicle.nickname}: ${l.type} due`}
                  date={l.nextDueDate}
                  description={l.nextDueMiles ? `Due at ${formatMiles(l.nextDueMiles)}` : undefined}
                />
              )}
            </Card>
          ))}
          {dueInsurance.map((p) => (
            <Card key={p.id} className="flex flex-wrap items-center gap-3 border-amber-500/30 bg-amber-500/10 p-4">
              <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-sm text-amber-800 dark:text-amber-300">
                <span className="font-medium">{p.provider}</span> insurance renews in{" "}
                {daysUntil(p.renewalDate)} days ({formatDate(p.renewalDate)})
              </p>
              <CalendarReminderButton
                title={`${vehicle.nickname}: ${p.provider} insurance renewal`}
                date={p.renewalDate}
              />
            </Card>
          ))}
        </div>
      )}

      <ScrollReveal delay={60}>
        <Card className="p-5">
          <p className="mb-4 text-sm font-medium text-text-secondary">Recent Activity</p>
        {activity.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Inbox className="size-6 text-slate-300" />
            <p className="text-sm text-text-muted">No activity logged yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-black/[0.08]">
            {activity.map((a) => {
              const Icon = ACTIVITY_ICON[a.kind];
              return (
                <li key={`${a.kind}-${a.id}`} className="flex items-center gap-3 py-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-primary">{a.title}</p>
                    <p className="text-xs text-text-muted">
                      {formatDate(a.date)} · {formatMiles(a.odometer)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                      "bg-red-500/12 text-red-700 dark:text-red-400"
                    )}
                  >
                    -{formatCurrency(a.cost)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      </ScrollReveal>

      <ScrollReveal delay={90}>
        <VehicleEquityCard vehicleId={vehicle.id} purchasePrice={vehicle.purchasePrice} />
      </ScrollReveal>

      <ScrollReveal delay={110}>
        <OdometerChart odometerLogs={odometerLogs} />
      </ScrollReveal>
    </div>
  );
}
