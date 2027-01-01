import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { isMissingTable } from "@/lib/visionQueries";

export async function PUT(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const date = String(body.date ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Date must be YYYY-MM-DD." }, { status: 400 });
  }

  const completedHabitIds = Array.isArray(body.completedHabitIds)
    ? [...new Set(body.completedHabitIds.map((x) => String(x)))]
    : undefined;
  const moodRaw = body.mood;
  const mood = moodRaw === null || moodRaw === undefined ? undefined : Math.max(1, Math.min(5, Math.round(Number(moodRaw))));

  try {
    const log = await prisma.dailyRoutineLog.upsert({
      where: { userId_date: { userId: user.id, date } },
      create: {
        userId: user.id,
        date,
        completedHabitIds: completedHabitIds ?? [],
        mood: mood ?? null,
        win: body.win !== undefined ? String(body.win).trim() || null : null,
        lesson: body.lesson !== undefined ? String(body.lesson).trim() || null : null,
        focus: body.focus !== undefined ? String(body.focus).trim() || null : null,
      },
      update: {
        ...(completedHabitIds !== undefined ? { completedHabitIds } : {}),
        ...(mood !== undefined ? { mood } : {}),
        ...(body.win !== undefined ? { win: String(body.win).trim() || null } : {}),
        ...(body.lesson !== undefined ? { lesson: String(body.lesson).trim() || null } : {}),
        ...(body.focus !== undefined ? { focus: String(body.focus).trim() || null } : {}),
      },
    });
    return NextResponse.json(log);
  } catch (err) {
    if (isMissingTable(err)) {
      return NextResponse.json({ error: "Run the Vision Board SQL migration in Supabase first." }, { status: 503 });
    }
    throw err;
  }
}
