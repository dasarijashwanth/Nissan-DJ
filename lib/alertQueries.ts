import { prisma } from "@/lib/prisma";
import type { Alert, AlertType } from "@/lib/types";
import { nowInAppTimezone } from "@/lib/utils";
import { sendPushToUser } from "@/lib/pushQueries";

export async function getAlerts(userId: string, type?: string, limit?: number): Promise<Alert[]> {
  const alerts = await prisma.alert.findMany({
    where: { userId, ...(type && type !== "all" ? { type } : {}) },
    orderBy: { createdAt: "desc" },
    ...(limit ? { take: limit } : {}),
  });
  return alerts.map((a) => ({
    ...a,
    type: a.type as AlertType,
    createdAt: a.createdAt.toISOString(),
  }));
}

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.alert.count({ where: { userId, isRead: false } });
}

export async function isAlertOwnedBy(alertId: string, userId: string): Promise<boolean> {
  const alert = await prisma.alert.findUnique({ where: { id: alertId }, select: { userId: true } });
  return alert?.userId === userId;
}

/** Skips creation if the same type+title alert was already created within dedupeDays (default 1 day). */
export async function createAlertIfNotDuplicate(
  userId: string,
  type: AlertType,
  title: string,
  message: string,
  link?: string | null,
  dedupeDays = 1
) {
  const since = nowInAppTimezone();
  since.setUTCHours(0, 0, 0, 0);
  if (dedupeDays > 1) {
    since.setUTCDate(since.getUTCDate() - (dedupeDays - 1));
  }

  const existing = await prisma.alert.findFirst({
    where: { userId, type, title, createdAt: { gte: since } },
    select: { id: true },
  });
  if (existing) return null;

  const alert = await prisma.alert.create({
    data: { userId, type, title, message, link: link ?? null },
  });

  await sendPushToUser(userId, { title, body: message, url: link });

  return alert;
}
