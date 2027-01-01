import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";

export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { preferences: true },
  });
  const prefs = (dbUser?.preferences as Record<string, unknown> | null) ?? {};
  return NextResponse.json({ state: prefs.planner2027 ?? null });
}

export async function PUT(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { state?: unknown } | null;
  if (!body || !body.state || typeof body.state !== "object") {
    return NextResponse.json({ error: "Invalid planner state." }, { status: 400 });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { preferences: true },
  });
  const current = (dbUser?.preferences as Record<string, unknown> | null) ?? {};
  const nextPrefs = { ...current, planner2027: body.state } as Prisma.InputJsonValue;

  await prisma.user.update({
    where: { id: user.id },
    data: { preferences: nextPrefs },
  });

  return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
}
