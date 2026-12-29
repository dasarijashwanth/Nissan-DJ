import Link from "next/link";
import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { AlertCircle, Car as CarIcon, PiggyBank, Send, TrendingUp } from "lucide-react";
import { getAuthUser } from "@/lib/supabase";
import { getSummary, getMonthlyChartData, getMonthsOfHistory, getTransactions } from "@/lib/queries";
import {
  getPrimaryVehicle,
  getFuelLogs,
  getMaintenanceLogs,
  getRepairLogs,
  getInsurancePolicies,
  getOdometerLogs,
} from "@/lib/vehicleQueries";
import { getBudgetsWithSpending } from "@/lib/budgetQueries";
import { getDueTodayCount } from "@/lib/recurringQueries";
import { getUserPreferences } from "@/lib/preferencesQueries";
import { getIndiaTransfers } from "@/lib/indiaTransferQueries";
import { getChitFunds } from "@/lib/chitFundQueries";
import { getStockHoldings, summarizeStocks } from "@/lib/stockQueries";
import { getUsdToInrRate } from "@/lib/exchangeRate";
import { getTrackingMode, categoryWhereForMode, scopeWhereForMode } from "@/lib/trackingMode";
import { calcSavingsRate, getBudgetStatus, groupByCategory } from "@/lib/analyticsUtils";
import { calcMonthVehicleCost } from "@/lib/vehicleUtils";
import { getWeeklyStats } from "@/lib/vehicleAnalytics";
import { monthRange, shortMonthLabel, formatCurrency, formatINR, formatDate, cn, nowInAppTimezone } from "@/lib/utils";
import { Card } from "@/components/ui/Card";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { SummaryCards } from "@/components/SummaryCards";
import { LazyMonthlyChart, LazySpendingDonutChart, LazyNetWorthHistoryChart } from "@/components/dashboard/LazyDashboardCharts";
import { SavingsRateMeter } from "@/components/SavingsRateMeter";
import { BudgetStatusStrip } from "@/components/BudgetStatusStrip";
import { ExportMenu } from "@/components/ExportMenu";
import { HeroGreeting } from "@/components/dashboard/HeroGreeting";
import { WeeklyMileageCard } from "@/components/dashboard/WeeklyMileageCard";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { FlipStatCard } from "@/components/ui/FlipStatCard";

export default async function DashboardPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const now = nowInAppTimezone();
  const { start, end } = monthRange(now.getUTCFullYear(), now.getUTCMonth());
  const month = now.getUTCMonth() + 1;
  const year = now.getUTCFullYear();
  const trackingMode = await getTrackingMode();
  const scopeWhere = scopeWhereForMode(trackingMode);
  const categoryWhere = categoryWhereForMode(trackingMode);
  const isVehicleMode = trackingMode === "vehicle";

  const [summary, monthsOfHistory, chartData, vehicle, budgets, dueTodayCount, preferences] = await Promise.all([
    getSummary(user.id, start, end, scopeWhere),
    getMonthsOfHistory(user.id, 6, scopeWhere),
    getMonthlyChartData(user.id, 6, scopeWhere),
    getPrimaryVehicle(user.id),
    getBudgetsWithSpending(user.id, month, year, categoryWhere),
    getDueTodayCount(user.id, categoryWhere),
    getUserPreferences(user.id),
  ]);
  const trimmedChartData = chartData.slice(-monthsOfHistory);

  const [fuelLogs, maintenanceLogs, repairLogs, insurancePolicies, odometerLogs] =
    vehicle && isVehicleMode
      ? await Promise.all([
          getFuelLogs(vehicle.id),
          getMaintenanceLogs(vehicle.id),
          getRepairLogs(vehicle.id),
          getInsurancePolicies(vehicle.id),
          getOdometerLogs(vehicle.id),
        ])
      : [[], [], [], [], []];

  const carCostThisMonth = calcMonthVehicleCost(fuelLogs, maintenanceLogs, repairLogs, insurancePolicies, now);
  const savingsRate = calcSavingsRate(summary.totalIncome, summary.totalExpenses);
  const budgetPills = budgets.map((b) => ({ category: b.category, status: getBudgetStatus(b.spent, b.amount) }));
  const weeklyStats = getWeeklyStats(fuelLogs, maintenanceLogs, repairLogs, odometerLogs, now, vehicle?.startOdometer);

  // Daily Life gets its own richer dashboard content (recent activity + spending mix) — Vehicle
  // mode's dashboard is untouched, so this only ever fetches/renders on the life-mode path.
  const [allLifeTxns, indiaTransfers, chitFunds, stockHoldings, usdRate] = isVehicleMode
    ? [[], [], [], [], 84]
    : await Promise.all([
        getTransactions(user.id, undefined, undefined, scopeWhere),
        getIndiaTransfers(user.id),
        getChitFunds(user.id),
        getStockHoldings(user.id),
        getUsdToInrRate(),
      ]);
  const periodTransactions = isVehicleMode
    ? []
    : allLifeTxns.filter((t) => {
        const d = new Date(t.date);
        return d >= start && d < end;
      });
  const totalIndiaInr = indiaTransfers.reduce((sum, t) => sum + t.amount, 0);
  const totalCheetiInr = chitFunds.filter((c) => c.type === "paid").reduce((sum, c) => sum + c.amount, 0);
  const currentMonthStocks = stockHoldings.filter((h) => h.year === year && h.month === month);
  const inStockStats = summarizeStocks(currentMonthStocks.filter((h) => h.market === "IN"));
  const usStockStats = summarizeStocks(currentMonthStocks.filter((h) => h.market === "US"));

  const netWorthHistory = isVehicleMode
    ? []
    : Array.from({ length: 6 }, (_, i) => {
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
        const y = d.getUTCFullYear();
        const m = d.getUTCMonth();
        const { end: bucketEnd } = monthRange(y, m);
        const usdNet = allLifeTxns
          .filter((t) => new Date(t.date) < bucketEnd)
          .reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
        const indiaToDate = indiaTransfers
          .filter((t) => new Date(t.date) < bucketEnd)
          .reduce((s, t) => s + t.amount, 0);
        const cheetiToDate = chitFunds
          .filter((c) => c.type === "paid" && new Date(c.date) < bucketEnd)
          .reduce((s, c) => s + c.amount, 0);
        const mStocks = stockHoldings.filter((h) => h.year === y && h.month === m + 1);
        const inVal = mStocks.filter((h) => h.market === "IN").reduce((s, h) => s + h.currentValue, 0);
        const usVal = mStocks.filter((h) => h.market === "US").reduce((s, h) => s + h.currentValue, 0);
        const inrAssetsUsd = usdRate > 0 ? (indiaToDate + cheetiToDate) / usdRate : 0;
        const stocksUsd = usVal + (usdRate > 0 ? inVal / usdRate : 0);
        return {
          month: shortMonthLabel(y, m),
          usdNet,
          inrAssetsUsd,
          stocksUsd,
          totalUsd: usdNet + inrAssetsUsd + stocksUsd,
        };
      });
  const recentTransactions = periodTransactions.slice(0, 5);
  const donutData = Object.entries(groupByCategory(periodTransactions.filter((t) => t.type === "expense"))).map(
    ([category, amount]) => ({ category, amount })
  );

  const displayName = preferences.displayName || user.email?.split("@")[0] || "";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <HeroGreeting name={displayName} />
        <div className="pt-6">
          <ExportMenu month={month} year={year} userEmail={user.email ?? ""} />
        </div>
      </div>

      {dueTodayCount > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
              {dueTodayCount} recurring transaction{dueTodayCount > 1 ? "s are" : " is"} due today
            </p>
          </div>
          <Link
            href="/recurring"
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-600"
          >
            Review
          </Link>
        </Card>
      )}

      <div className={cn("grid grid-cols-1 gap-4", isVehicleMode ? "sm:grid-cols-2 lg:grid-cols-5" : "")}>
        <div className={isVehicleMode ? "sm:col-span-2 lg:col-span-3" : ""}>
          <SummaryCards {...summary} />
        </div>
        {isVehicleMode &&
          (vehicle ? (
            <>
              <Card
                className="card-stat p-5"
                style={{ "--card-accent-color": "var(--color-accent)", animationDelay: "180ms" } as CSSProperties}
              >
                <p className="text-sm font-medium text-text-muted">Car Cost</p>
                <p className="mt-4 text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                  <AnimatedAmount value={carCostThisMonth} formatType="usd" />
                </p>
              </Card>
              <WeeklyMileageCard {...weeklyStats} style={{ animationDelay: "240ms" }} />
            </>
          ) : (
            <Card
              className="flex flex-col items-center justify-center gap-2 p-5 text-center sm:col-span-2"
              style={{ animationDelay: "180ms" }}
            >
              <CarIcon className="size-6 text-amber-500" />
              <p className="text-sm font-medium text-text-secondary">No vehicle yet</p>
              <Link href="/vehicles/new" className="text-sm font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
                Add your vehicle →
              </Link>
            </Card>
          ))}
      </div>

      <ScrollReveal delay={60}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <SavingsRateMeter rate={savingsRate} />
          </div>
          <div className="flex flex-col justify-center gap-2 lg:col-span-2">
            <p className="text-xs font-medium text-text-muted">Budget Status</p>
            <BudgetStatusStrip budgets={budgetPills} />
            {budgetPills.length === 0 && (
              <p className="text-sm text-text-muted">
                No budgets set.{" "}
                <Link href="/budgets" className="text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
                  Set one up
                </Link>
                .
              </p>
            )}
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={90}>
        <LazyMonthlyChart data={trimmedChartData} months={monthsOfHistory} />
      </ScrollReveal>

      {!isVehicleMode && (
        <>
          <ScrollReveal delay={110}>
            <Card className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-text-secondary">Family Savings &amp; Transfers</p>
              <div className="flex items-center gap-3 text-xs font-medium">
                <Link
                  href="/india"
                  className="inline-flex items-center gap-1 text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  <Send className="size-3.5" />
                  Sent to India
                </Link>
                <Link
                  href="/cheeti"
                  className="inline-flex items-center gap-1 text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  <PiggyBank className="size-3.5" />
                  Cheeti
                </Link>
                <Link
                  href="/stocks"
                  className="inline-flex items-center gap-1 text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  <TrendingUp className="size-3.5" />
                  Stocks
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <FlipStatCard
                front={
                  <>
                    <p className="text-xs text-text-muted">Sent to India</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-text-primary">
                      <AnimatedAmount value={totalIndiaInr} formatType="inr" />
                    </p>
                    <p className="text-[11px] text-text-muted">All time · tap to flip</p>
                  </>
                }
                back={
                  <>
                    <p className="text-xs text-text-muted">Approx. USD</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-text-primary">
                      <AnimatedAmount value={usdRate > 0 ? totalIndiaInr / usdRate : 0} formatType="usd" />
                    </p>
                    <Link
                      href="/india"
                      className="mt-1 text-xs font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-400"
                    >
                      Open India transfers →
                    </Link>
                  </>
                }
              />
              <FlipStatCard
                front={
                  <>
                    <p className="text-xs text-text-muted">Cheeti Saved</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-text-primary">
                      <AnimatedAmount value={totalCheetiInr} formatType="inr" />
                    </p>
                    <p className="text-[11px] text-text-muted">All time · tap to flip</p>
                  </>
                }
                back={
                  <>
                    <p className="text-xs text-text-muted">Approx. USD</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-text-primary">
                      <AnimatedAmount value={usdRate > 0 ? totalCheetiInr / usdRate : 0} formatType="usd" />
                    </p>
                    <Link
                      href="/cheeti"
                      className="mt-1 text-xs font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-400"
                    >
                      Open Cheeti →
                    </Link>
                  </>
                }
              />
              <FlipStatCard
                front={
                  <>
                    <p className="text-xs text-text-muted">IND Stocks</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-text-primary">
                      <AnimatedAmount value={inStockStats.currentValue} formatType="inr" />
                    </p>
                    <p
                      className={cn(
                        "text-xs tabular-nums font-medium",
                        inStockStats.profit >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      )}
                    >
                      {inStockStats.profit >= 0 ? "+" : "-"}
                      {formatINR(Math.abs(inStockStats.profit))}
                    </p>
                  </>
                }
                back={
                  <>
                    <p className="text-xs text-text-muted">Invested: {formatINR(inStockStats.invested)}</p>
                    <p
                      className={cn(
                        "mt-0.5 text-xs font-semibold tabular-nums",
                        inStockStats.profit >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      )}
                    >
                      Return: {inStockStats.pct >= 0 ? "+" : ""}
                      {inStockStats.pct.toFixed(1)}%
                    </p>
                    <Link
                      href="/stocks"
                      className="mt-1 text-xs font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-400"
                    >
                      Manage IND stocks →
                    </Link>
                  </>
                }
              />
              <FlipStatCard
                front={
                  <>
                    <p className="text-xs text-text-muted">USA Stocks</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-text-primary">
                      <AnimatedAmount value={usStockStats.currentValue} formatType="usd" />
                    </p>
                    <p
                      className={cn(
                        "text-xs tabular-nums font-medium",
                        usStockStats.profit >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      )}
                    >
                      {usStockStats.profit >= 0 ? "+" : "-"}
                      {formatCurrency(Math.abs(usStockStats.profit))}
                    </p>
                  </>
                }
                back={
                  <>
                    <p className="text-xs text-text-muted">Invested: {formatCurrency(usStockStats.invested)}</p>
                    <p
                      className={cn(
                        "mt-0.5 text-xs font-semibold tabular-nums",
                        usStockStats.profit >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      )}
                    >
                      Return: {usStockStats.pct >= 0 ? "+" : ""}
                      {usStockStats.pct.toFixed(1)}%
                    </p>
                    <Link
                      href="/stocks"
                      className="mt-1 text-xs font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-400"
                    >
                      Manage USA stocks →
                    </Link>
                  </>
                }
              />
              <FlipStatCard
                front={
                  <>
                    <p className="text-xs text-text-muted">Combined (USD)</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                      <AnimatedAmount
                        value={
                          summary.netBalance +
                          usStockStats.currentValue +
                          (usdRate > 0 ? (totalIndiaInr + totalCheetiInr + inStockStats.currentValue) / usdRate : 0)
                        }
                        formatType="usd"
                      />
                    </p>
                    <p className="text-[11px] text-text-muted">Net + INR + Stocks</p>
                  </>
                }
                back={
                  <>
                    <p className="text-xs text-text-muted">FX rate used</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-text-primary">
                      ₹{usdRate.toFixed(2)} / $1
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-muted">Updated daily</p>
                  </>
                }
              />
            </div>
          </Card>
          </ScrollReveal>

          <ScrollReveal delay={120}>
            <LazyNetWorthHistoryChart data={netWorthHistory} />
          </ScrollReveal>

          <ScrollReveal delay={130}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <LazySpendingDonutChart data={donutData} />
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-medium text-text-secondary">Recent Transactions</p>
              <Link href="/transactions" className="text-xs font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
                View all
              </Link>
            </div>
            {recentTransactions.length === 0 ? (
              <p className="py-6 text-center text-sm text-text-muted">No transactions yet this month.</p>
            ) : (
              <ul className="divide-y divide-black/[0.08]">
                {recentTransactions.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text-primary">{t.title}</p>
                      <p className="text-xs text-text-muted">
                        {t.category} · {formatDate(t.date)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 text-sm font-medium tabular-nums",
                        t.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                      )}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {formatCurrency(t.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          </div>
          </ScrollReveal>
        </>
      )}
    </div>
  );
}
