"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { cn, formatCurrency } from "@/lib/utils";

export interface HealthCheckItem {
  label: string;
  detail: string;
  status: "good" | "warn" | "bad";
  points: number;
  maxPoints: number;
}

export function VehicleHealthGauge({
  score,
  checks,
}: {
  score: number;
  checks: HealthCheckItem[];
}) {
  const size = 128;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const color = clamped >= 80 ? "#10b981" : clamped >= 55 ? "#f59e0b" : "#ef4444";
  const grade = clamped >= 85 ? "Excellent" : clamped >= 70 ? "Good" : clamped >= 50 ? "Needs Attention" : "Critical";

  return (
    <Card className="p-5">
      <div className="mb-4">
        <p className="text-sm font-medium text-text-secondary">Vehicle Health Score</p>
        <p className="text-xs text-text-muted">Live score from maintenance, oil life, insurance &amp; MPG</p>
      </div>

      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative shrink-0">
          <svg width={size} height={size} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--chart-grid)" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth={stroke}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tabular-nums text-text-primary">
              <AnimatedAmount value={clamped} formatType="integer" />
            </span>
            <span className="text-[11px] font-medium" style={{ color }}>
              {grade}
            </span>
          </div>
        </div>

        <ul className="w-full flex-1 space-y-2.5">
          {checks.map((c) => {
            const Icon = c.status === "good" ? CheckCircle2 : c.status === "warn" ? AlertTriangle : XCircle;
            return (
              <li key={c.label} className="flex items-start justify-between gap-3 rounded-lg border border-black/[0.06] px-3 py-2">
                <div className="flex items-start gap-2">
                  <Icon
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      c.status === "good"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : c.status === "warn"
                          ? "text-amber-500"
                          : "text-red-500"
                    )}
                  />
                  <div>
                    <p className="text-xs font-medium text-text-primary">{c.label}</p>
                    <p className="text-[11px] text-text-muted">{c.detail}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-text-secondary">
                  {c.points}/{c.maxPoints}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

export function DepreciationCurveChart({
  vehicleId,
  purchasePrice,
  startOdometer,
  currentOdometer,
}: {
  vehicleId: string;
  purchasePrice: number | null;
  startOdometer: number;
  currentOdometer: number;
}) {
  const [savedLoan, setSavedLoan] = useState<number>(0);
  const [savedResale, setSavedResale] = useState<number>(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`dj-vehicle-equity:${vehicleId}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { resaleValue?: number; loanBalance?: number };
      const raf = requestAnimationFrame(() => {
        setSavedLoan(Number(parsed.loanBalance) || 0);
        setSavedResale(Number(parsed.resaleValue) || 0);
      });
      return () => cancelAnimationFrame(raf);
    } catch {
      // ignore
    }
  }, [vehicleId]);

  const basePrice = purchasePrice && purchasePrice > 0 ? purchasePrice : savedResale > 0 ? Math.round(savedResale / 0.85) : 0;
  if (basePrice <= 0) {
    return (
      <Card className="p-5">
        <p className="text-sm font-medium text-text-secondary">Depreciation &amp; Resale Curve</p>
        <p className="mt-2 text-sm text-text-muted">
          Add a purchase price in vehicle settings (or update your Resale Value on the vehicle hub) to plot your depreciation and loan payoff curve.
        </p>
      </Card>
    );
  }

  const totalMiles = Math.max(10000, currentOdometer - startOdometer);
  const currentEst = savedResale > 0 ? savedResale : Math.round(basePrice * Math.pow(0.88, totalMiles / 15000));

  const data = Array.from({ length: 6 }, (_, i) => {
    const year = i;
    // Standard ~12%/yr depreciation curve anchored from current est forward 5 years
    const resale = Math.round(currentEst * Math.pow(0.88, year));
    // Straight-line payoff projection if a loan balance is tracked (assumes ~36-mo remaining avg)
    const loan = savedLoan > 0 ? Math.max(0, Math.round(savedLoan * (1 - year / 3))) : 0;
    return {
      label: year === 0 ? "Now" : `+${year} yr`,
      resale,
      ...(savedLoan > 0 ? { loan } : {}),
    };
  });

  return (
    <Card className="p-5">
      <div className="mb-4">
        <p className="text-sm font-medium text-text-secondary">Depreciation &amp; Resale Curve (5-Year Projection)</p>
        <p className="text-xs text-text-muted">
          Estimated resale trajectory (~12%/yr){savedLoan > 0 ? " vs. remaining loan payoff" : ""}
        </p>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--chart-axis)", fontSize: 12 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
              width={74}
              tickFormatter={(v: number) => formatCurrency(v)}
            />
            <Tooltip
              formatter={(value, name) => [
                formatCurrency(Number(value)),
                name === "resale" ? "Est. Resale Value" : "Remaining Loan",
              ]}
              contentStyle={{
                borderRadius: 8,
                border: "1px solid var(--chart-grid)",
                backgroundColor: "var(--chart-tooltip-bg)",
                fontSize: 13,
              }}
              labelStyle={{ color: "var(--text-primary)" }}
              itemStyle={{ color: "var(--text-secondary)" }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="resale" name="Est. Resale Value" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
            {savedLoan > 0 && (
              <Line type="monotone" dataKey="loan" name="Remaining Loan" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
