import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { isStockHoldingOwnedBy } from "@/lib/stockQueries";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!(await isStockHoldingOwnedBy(id, user.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  if (body.market === "IN" || body.market === "US") data.market = body.market;
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) return NextResponse.json({ error: "Stock name is required." }, { status: 400 });
    data.name = name;
  }
  if (body.invested !== undefined) {
    const invested = Number(body.invested);
    if (!Number.isFinite(invested) || invested < 0) {
      return NextResponse.json({ error: "Invalid invested amount." }, { status: 400 });
    }
    data.invested = invested;
  }
  if (body.currentValue !== undefined) {
    const currentValue = Number(body.currentValue);
    if (!Number.isFinite(currentValue) || currentValue < 0) {
      return NextResponse.json({ error: "Invalid live value." }, { status: 400 });
    }
    data.currentValue = currentValue;
  }
  if (body.month !== undefined) {
    const month = Number(body.month);
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return NextResponse.json({ error: "Month must be 1–12." }, { status: 400 });
    }
    data.month = month;
  }
  if (body.year !== undefined) {
    const year = Number(body.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: "Year must be 2000–2100." }, { status: 400 });
    }
    data.year = year;
  }
  if (body.notes !== undefined) data.notes = String(body.notes).trim() || null;

  const updated = await prisma.stockHolding.update({ where: { id }, data });
  return NextResponse.json({ ...updated, createdAt: updated.createdAt.toISOString() });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!(await isStockHoldingOwnedBy(id, user.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.stockHolding.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
