import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { isMissingTable } from "@/lib/visionQueries";

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = String(body.title ?? "").trim();
  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });

  const atRaw = String(body.achievedAt ?? "").trim();
  const achievedAt = atRaw ? new Date(atRaw) : new Date();

  try {
    const item = await prisma.achievement.create({
      data: {
        userId: user.id,
        title,
        category: String(body.category ?? "Lifestyle").trim() || "Lifestyle",
        notes: String(body.notes ?? "").trim() || null,
        achievedAt: Number.isNaN(achievedAt.getTime()) ? new Date() : achievedAt,
      },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (err) {
    if (isMissingTable(err)) {
      return NextResponse.json({ error: "Run the Vision Board SQL migration in Supabase first." }, { status: 503 });
    }
    throw err;
  }
}
