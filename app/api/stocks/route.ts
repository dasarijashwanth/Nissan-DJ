import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { getStockHoldings } from "@/lib/stockQueries";

function validateStockInput(body: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const market = body.market === "US" ? "US" : body.market === "IN" ? "IN" : "";
  const name = String(body.name ?? "").trim();
  const invested = Number(body.invested);
  const currentValue = Number(body.currentValue);
  const now = new Date();
  const month = Number(body.month ?? now.getUTCMonth() + 1);
  const year = Number(body.year ?? now.getUTCFullYear());
  const notes = String(body.notes ?? "").trim() || null;

  if (!market) errors.market = "Choose India (IN) or USA (US).";
  if (!name) errors.name = "Enter a stock name.";
  if (!Number.isFinite(invested) || invested < 0) errors.invested = "Enter a valid invested amount.";
  if (!Number.isFinite(currentValue) || currentValue < 0) errors.currentValue = "Enter a valid live value.";
  if (!Number.isInteger(month) || month < 1 || month > 12) errors.month = "Month must be 1–12.";
  if (!Number.isInteger(year) || year < 2000 || year > 2100) errors.year = "Year must be 2000–2100.";

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { market, name, invested, currentValue, month, year, notes },
  };
}

export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getStockHoldings(user.id));
}

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const { valid, errors, data } = validateStockInput(body);
  if (!valid) return NextResponse.json({ errors }, { status: 400 });

  try {
    const row = await prisma.stockHolding.create({
      data: { userId: user.id, ...data },
    });
    return NextResponse.json({ ...row, createdAt: row.createdAt.toISOString() }, { status: 201 });
  } catch (err) {
    if ((err as { code?: string })?.code === "P2021") {
      return NextResponse.json(
        { error: "Stocks table is not set up in the database yet. Run the StockHolding SQL migration in Supabase." },
        { status: 503 }
      );
    }
    throw err;
  }
}
