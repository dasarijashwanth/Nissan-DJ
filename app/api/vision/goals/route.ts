import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { isMissingTable } from "@/lib/visionQueries";

export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const goals = await prisma.visionGoal.findMany({ where: { userId: user.id }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
    return NextResponse.json(goals);
  } catch (err) {
    if (isMissingTable(err)) return NextResponse.json([]);
    throw err;
  }
}

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = String(body.title ?? "").trim();
  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });

  const progress = Math.max(0, Math.min(100, Math.round(Number(body.progress) || 0)));
  const dueRaw = String(body.dueDate ?? "").trim();
  const dueDate = dueRaw ? new Date(dueRaw) : null;

  try {
    const goal = await prisma.visionGoal.create({
      data: {
        userId: user.id,
        title,
        category: String(body.category ?? "Lifestyle").trim() || "Lifestyle",
        quarter: String(body.quarter ?? "All Year").trim() || "All Year",
        why: String(body.why ?? "").trim() || null,
        imageUrl: String(body.imageUrl ?? "").trim() || null,
        progress,
        status: progress >= 100 || body.status === "completed" ? "completed" : "active",
        dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null,
      },
    });
    return NextResponse.json(goal, { status: 201 });
  } catch (err) {
    if (isMissingTable(err)) {
      return NextResponse.json({ error: "Run the Vision Board SQL migration in Supabase first." }, { status: 503 });
    }
    throw err;
  }
}
