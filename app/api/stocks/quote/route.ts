import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";

export async function GET(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const rawSymbol = (searchParams.get("symbol") ?? "").trim().toUpperCase();
  const market = searchParams.get("market") === "IN" ? "IN" : "US";

  if (!rawSymbol || !/^[A-Z0-9.-]{1,20}$/.test(rawSymbol)) {
    return NextResponse.json({ error: "Invalid ticker symbol." }, { status: 400 });
  }

  const symbol =
    market === "IN" && !rawSymbol.endsWith(".NS") && !rawSymbol.endsWith(".BO")
      ? `${rawSymbol}.NS`
      : rawSymbol;

  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`,
      {
        headers: { "user-agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) {
      return NextResponse.json({ error: `Could not fetch quote for ${symbol}.` }, { status: 502 });
    }
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            symbol?: string;
            currency?: string;
            regularMarketPrice?: number;
            chartPreviousClose?: number;
          };
        }>;
      };
    };
    const meta = json.chart?.result?.[0]?.meta;
    const price = meta?.regularMarketPrice;
    if (typeof price !== "number" || !Number.isFinite(price)) {
      return NextResponse.json({ error: `No live price found for ${symbol}.` }, { status: 404 });
    }
    const prev = meta?.chartPreviousClose;
    const changePct = typeof prev === "number" && prev > 0 ? ((price - prev) / prev) * 100 : null;
    return NextResponse.json({
      symbol: meta?.symbol ?? symbol,
      price,
      currency: meta?.currency ?? (market === "IN" ? "INR" : "USD"),
      previousClose: prev ?? null,
      changePct,
    });
  } catch {
    return NextResponse.json({ error: "Quote service timed out. Try again." }, { status: 504 });
  }
}
