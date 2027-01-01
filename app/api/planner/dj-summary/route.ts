import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { getTransactions } from "@/lib/queries";
import { getIndiaTransfers } from "@/lib/indiaTransferQueries";
import { getChitFunds } from "@/lib/chitFundQueries";
import { getStockHoldings } from "@/lib/stockQueries";
import { getUsdToInrRate } from "@/lib/exchangeRate";

export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [lifeTxns, carTxns, india, cheeti, stocks, usdRate] = await Promise.all([
    getTransactions(user.id, undefined, undefined, { scope: "life" }),
    getTransactions(user.id, undefined, undefined, { scope: "vehicle" }),
    getIndiaTransfers(user.id),
    getChitFunds(user.id),
    getStockHoldings(user.id),
    getUsdToInrRate(),
  ]);

  const lifeUsdNet = lifeTxns.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
  const carUsdNet = carTxns.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
  const usdNet = lifeUsdNet;
  const indiaInr = india.reduce((s, t) => s + t.amount, 0);
  const cheetiInr = cheeti.filter((c) => c.type === "paid").reduce((s, c) => s + c.amount, 0);

  // Use the latest logged month for stocks
  const latestKey = stocks.length
    ? Math.max(...stocks.map((s) => s.year * 100 + s.month))
    : 0;
  const latestStocks = latestKey ? stocks.filter((s) => s.year * 100 + s.month === latestKey) : [];
  const inStocksInr = latestStocks.filter((s) => s.market === "IN").reduce((s, h) => s + h.currentValue, 0);
  const usStocksUsd = latestStocks.filter((s) => s.market === "US").reduce((s, h) => s + h.currentValue, 0);

  const indiaUsdEq = usdRate > 0 ? (indiaInr + cheetiInr + inStocksInr) / usdRate : 0;
  const combinedUsd = Math.round(lifeUsdNet + usStocksUsd + indiaUsdEq);
  const combinedWithCarUsd = Math.round(lifeUsdNet + carUsdNet + usStocksUsd + indiaUsdEq);

  return NextResponse.json({
    usdNet: Math.round(usdNet),
    lifeUsdNet: Math.round(lifeUsdNet),
    carUsdNet: Math.round(carUsdNet),
    indiaInr: Math.round(indiaInr),
    cheetiInr: Math.round(cheetiInr),
    inStocksInr: Math.round(inStocksInr),
    usStocksUsd: Math.round(usStocksUsd),
    usdRate,
    combinedUsd,
    combinedWithCarUsd,
  });
}
