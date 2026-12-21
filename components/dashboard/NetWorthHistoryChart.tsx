"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";

export interface NetWorthPoint {
  month: string;
  totalUsd: number;
  usdNet: number;
  inrAssetsUsd: number;
  stocksUsd: number;
}

export function NetWorthHistoryChart({ data }: { data: NetWorthPoint[] }) {
  if (data.length === 0) return null;

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-text-secondary">Net Worth History (approx. USD)</p>
          <p className="text-xs text-text-muted">Cumulative USD net + India transfers + Cheeti + IND/USA stocks</p>
        </div>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="netWorthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "var(--chart-axis)", fontSize: 12 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
              width={74}
              tickFormatter={(v: number) => formatCurrency(v)}
            />
            <Tooltip
              formatter={(value, name) => {
                const label =
                  name === "totalUsd"
                    ? "Total Net Worth"
                    : name === "usdNet"
                      ? "USD Net"
                      : name === "inrAssetsUsd"
                        ? "India + Cheeti"
                        : "Stocks";
                return [formatCurrency(Number(value)), label];
              }}
              contentStyle={{
                borderRadius: 8,
                border: "1px solid var(--chart-grid)",
                backgroundColor: "var(--chart-tooltip-bg)",
                fontSize: 13,
              }}
              labelStyle={{ color: "var(--text-primary)" }}
              itemStyle={{ color: "var(--text-secondary)" }}
            />
            <Area
              type="monotone"
              dataKey="totalUsd"
              stroke="#6366f1"
              strokeWidth={2.5}
              fill="url(#netWorthGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
