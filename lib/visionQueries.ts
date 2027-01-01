import { prisma } from "@/lib/prisma";

export interface VisionGoalDTO {
  id: string;
  title: string;
  category: string;
  quarter: string;
  why: string | null;
  imageUrl: string | null;
  progress: number;
  status: string;
  dueDate: string | null;
  createdAt: string;
}

export interface RoutineHabitDTO {
  id: string;
  title: string;
  block: "morning" | "afternoon" | "evening";
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface DailyRoutineLogDTO {
  id: string;
  date: string;
  completedHabitIds: string[];
  mood: number | null;
  win: string | null;
  lesson: string | null;
  focus: string | null;
  updatedAt: string;
}

export interface AchievementDTO {
  id: string;
  title: string;
  category: string;
  notes: string | null;
  achievedAt: string;
  createdAt: string;
}

export const isMissingTable = (err: unknown) => (err as { code?: string })?.code === "P2021";

export async function getVisionBundle(userId: string): Promise<{
  goals: VisionGoalDTO[];
  habits: RoutineHabitDTO[];
  logs: DailyRoutineLogDTO[];
  achievements: AchievementDTO[];
  dbReady: boolean;
}> {
  try {
    const [goals, habits, logs, achievements] = await Promise.all([
      prisma.visionGoal.findMany({ where: { userId }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] }),
      prisma.routineHabit.findMany({ where: { userId, isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      prisma.dailyRoutineLog.findMany({ where: { userId }, orderBy: { date: "desc" } }),
      prisma.achievement.findMany({ where: { userId }, orderBy: { achievedAt: "desc" } }),
    ]);

    return {
      dbReady: true,
      goals: goals.map((g) => ({
        id: g.id,
        title: g.title,
        category: g.category,
        quarter: g.quarter,
        why: g.why,
        imageUrl: g.imageUrl,
        progress: g.progress,
        status: g.status,
        dueDate: g.dueDate ? g.dueDate.toISOString() : null,
        createdAt: g.createdAt.toISOString(),
      })),
      habits: habits.map((h) => ({
        id: h.id,
        title: h.title,
        block: h.block === "afternoon" || h.block === "evening" ? h.block : "morning",
        isActive: h.isActive,
        sortOrder: h.sortOrder,
        createdAt: h.createdAt.toISOString(),
      })),
      logs: logs.map((l) => ({
        id: l.id,
        date: l.date,
        completedHabitIds: l.completedHabitIds ?? [],
        mood: l.mood,
        win: l.win,
        lesson: l.lesson,
        focus: l.focus,
        updatedAt: l.updatedAt.toISOString(),
      })),
      achievements: achievements.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        notes: a.notes,
        achievedAt: a.achievedAt.toISOString(),
        createdAt: a.createdAt.toISOString(),
      })),
    };
  } catch (err) {
    if (isMissingTable(err)) {
      return { dbReady: false, goals: [], habits: [], logs: [], achievements: [] };
    }
    throw err;
  }
}
