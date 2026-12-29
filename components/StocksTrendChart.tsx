"use client";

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
import { Card } from "@/components/ui/Card";
import { formatCurrency, formatINR } from "@/lib/utils";
import type { StockMarket } from "@/lib/stockQueries";

export interface StockTrendPoint {
  month: string;
  invested: number;
  live: number;
  profit: number;
}

export function StocksTrendChart({
  data,
  market,
}: {
  data: StockTrendPoint[];
  market: StockMarket;
}) {
  if (data.every((d) => d.invested === 0 && d.live === 0)) return null;
  const fmt = (v: number) => (market === "IN" ? formatINR(v) : formatCurrency(v));

  return (
    <Card className="p-5">
      <div className="mb-4">
        <p className="text-sm font-medium text-text-secondary">
          {market === "IN" ? "India" : "USA"} Portfolio Trend (Last 6 Months)
        </p>
        <p className="text-xs text-text-muted">Invested vs. Live Value vs. Profit</p>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "var(--chart-axis)", fontSize: 12 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
              width={78}
              tickFormatter={(v: number) => fmt(v)}
            />
            <Tooltip
              formatter={(value, name) => [
                fmt(Number(value)),
                name === "invested" ? "Invested" : name === "live" ? "Live Value" : "Profit",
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
            <Line type="monotone" dataKey="invested" name="Invested" stroke="var(--chart-axis)" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="live" name="Live Value" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="profit" name="Profit" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
