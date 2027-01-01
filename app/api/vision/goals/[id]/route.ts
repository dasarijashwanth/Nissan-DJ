import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await prisma.visionGoal.findUnique({ where: { id } });
  if (!existing || existing.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = String(body.title).trim();
  if (body.category !== undefined) data.category = String(body.category).trim();
  if (body.quarter !== undefined) data.quarter = String(body.quarter).trim();
  if (body.why !== undefined) data.why = String(body.why).trim() || null;
  if (body.imageUrl !== undefined) data.imageUrl = String(body.imageUrl).trim() || null;
  if (body.progress !== undefined) data.progress = Math.max(0, Math.min(100, Math.round(Number(body.progress) || 0)));
  if (body.status === "active" || body.status === "completed") data.status = body.status;

  const updated = await prisma.visionGoal.update({ where: { id }, data });

  // Auto-log an Achievement when a goal transitions to completed!
  if (existing.status !== "completed" && updated.status === "completed") {
    await prisma.achievement.create({
      data: {
        userId: user.id,
        title: `Completed: ${updated.title}`,
        category: updated.category,
        notes: updated.why || `${updated.quarter} 2027 goal achieved!`,
      },
    });
  }

  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await prisma.visionGoal.findUnique({ where: { id }, select: { userId: true } });
  if (!existing || existing.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.visionGoal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
