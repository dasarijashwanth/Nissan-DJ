import { prisma } from "@/lib/prisma";

export type StockMarket = "IN" | "US";

export interface StockHoldingDTO {
  id: string;
  userId: string;
  market: StockMarket;
  name: string;
  invested: number;
  currentValue: number;
  month: number;
  year: number;
  notes: string | null;
  createdAt: string;
}

export async function getStockHoldings(userId: string): Promise<StockHoldingDTO[]> {
  const rows = await prisma.stockHolding.findMany({
    where: { userId },
    orderBy: [{ year: "desc" }, { month: "desc" }, { createdAt: "desc" }],
  });

  return rows.map((r) => ({
    ...r,
    market: r.market === "US" ? "US" : "IN",
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function isStockHoldingOwnedBy(id: string, userId: string): Promise<boolean> {
  const r = await prisma.stockHolding.findUnique({ where: { id }, select: { userId: true } });
  return r?.userId === userId;
}

export function summarizeStocks(rows: StockHoldingDTO[]) {
  const invested = rows.reduce((s, r) => s + r.invested, 0);
  const currentValue = rows.reduce((s, r) => s + r.currentValue, 0);
  const profit = currentValue - invested;
  const pct = invested > 0 ? (profit / invested) * 100 : 0;
  return { invested, currentValue, profit, pct };
}
