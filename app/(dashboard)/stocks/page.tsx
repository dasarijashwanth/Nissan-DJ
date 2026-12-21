import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getAuthUser } from "@/lib/supabase";
import { getStockHoldings } from "@/lib/stockQueries";
import { getUsdToInrRate } from "@/lib/exchangeRate";
import { monthLabel, nowInAppTimezone } from "@/lib/utils";
import { StocksManager } from "@/components/StocksManager";

function shiftMonth(year: number, month: number, delta: number) {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export default async function StocksPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const now = nowInAppTimezone();
  const rawYear = Number(params.year);
  const year = Number.isInteger(rawYear) && rawYear >= 2000 && rawYear <= 2100 ? rawYear : now.getUTCFullYear();
  const rawMonth = Number(params.month);
  const month = Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12 ? rawMonth : now.getUTCMonth() + 1;

  const [allHoldings, usdRate] = await Promise.all([getStockHoldings(user.id), getUsdToInrRate()]);
  const monthHoldings = allHoldings.filter((h) => h.year === year && h.month === month);

  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Stocks</h1>
          <p className="text-sm text-text-muted">
            Track India (INR) and USA (USD) holdings monthly — invested, live value, and profit.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href={`/stocks?year=${prev.year}&month=${prev.month}`}
            className="rounded-md p-1.5 text-text-muted hover:bg-black/[0.06]"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <span className="w-36 text-center text-sm font-medium text-text-primary">
            {monthLabel(year, month - 1)}
          </span>
          <Link
            href={`/stocks?year=${next.year}&month=${next.month}`}
            className="rounded-md p-1.5 text-text-muted hover:bg-black/[0.06]"
            aria-label="Next month"
          >
            <ChevronRight className="size-5" />
          </Link>
        </div>
      </div>

      <StocksManager holdings={monthHoldings} month={month} year={year} usdRate={usdRate} />
    </div>
  );
}
