import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { isMissingTable } from "@/lib/visionQueries";

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = String(body.title ?? "").trim();
  const block = body.block === "afternoon" || body.block === "evening" ? body.block : "morning";
  if (!title) return NextResponse.json({ error: "Habit title is required." }, { status: 400 });

  try {
    const habit = await prisma.routineHabit.create({
      data: { userId: user.id, title, block },
    });
    return NextResponse.json(habit, { status: 201 });
  } catch (err) {
    if (isMissingTable(err)) {
      return NextResponse.json({ error: "Run the Vision Board SQL migration in Supabase first." }, { status: 503 });
    }
    throw err;
  }
}
