"use server";

import { revalidatePath } from "next/cache";
import { generateWeeklySummary } from "@/lib/ai";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Generates a weekly summary for a user using AI
 */
export async function generateUserWeeklySummary(
  userId: string,
  weekStartDate: Date
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { timezone: true },
    });

    if (!user) {
      return { success: false, error: "User not found" };
    }

    const _userTimezone = user.timezone || "UTC";
    const weekEnd = new Date(weekStartDate);
    weekEnd.setDate(weekEnd.getDate() + 7);

    // Get check-ins for the week
    const checkins = await prisma.checkin.findMany({
      where: {
        userId,
        createdAt: {
          gte: weekStartDate,
          lt: weekEnd,
        },
      },
      select: {
        message: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });

    // Get sessions for the week
    const sessions = await prisma.focusSession.findMany({
      where: {
        userId,
        startedAt: {
          gte: weekStartDate,
          lt: weekEnd,
        },
      },
      select: {
        duration: true,
        startedAt: true,
        completed: true,
      },
      orderBy: { startedAt: "asc" },
    });

    // Get pod activity (get the first pod the user is in)
    const podMember = await prisma.podMember.findFirst({
      where: { userId },
      include: {
        pod: {
          select: {
            name: true,
            members: {
              select: {
                id: true,
              },
            },
          },
        },
      },
    });

    const podActivity = podMember
      ? {
          podName: podMember.pod.name,
          memberCount: podMember.pod.members.length,
        }
      : {
          podName: "No pod",
          memberCount: 0,
        };

    // Generate AI summary
    const summaryText = await generateWeeklySummary({
      checkins,
      sessions,
      podActivity,
      weekStart: weekStartDate,
      weekEnd,
    });

    // Save summary
    const summary = await prisma.weeklySummary.create({
      data: {
        userId,
        weekStartDate,
        summary: summaryText,
      },
    });

    revalidatePath("/portal");

    return { success: true, data: { id: summary.id } };
  } catch (error) {
    console.error("Error generating weekly summary:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to generate weekly summary" };
  }
}

/**
 * Gets weekly summaries for a user
 */
export async function getWeeklySummaries(userId: string, limit = 10) {
  const summaries = await prisma.weeklySummary.findMany({
    where: { userId },
    take: limit,
    orderBy: { weekStartDate: "desc" },
  });

  return summaries.map((s) => ({
    id: s.id,
    weekStartDate: s.weekStartDate,
    summary: s.summary,
    createdAt: s.createdAt,
  }));
}

/**
 * Gets a specific weekly summary
 */
export async function getWeeklySummary(userId: string, weekStartDate: Date) {
  const summary = await prisma.weeklySummary.findUnique({
    where: {
      userId_weekStartDate: {
        userId,
        weekStartDate,
      },
    },
  });

  if (!summary) {
    return null;
  }

  return {
    id: summary.id,
    weekStartDate: summary.weekStartDate,
    summary: summary.summary,
    createdAt: summary.createdAt,
  };
}

/**
 * Manually triggers summary generation for the current user
 */
export async function triggerWeeklySummary(): Promise<
  ActionResult<{ id: string }>
> {
  try {
    const user = await requireAuth();

    // Calculate the start of the current week (Sunday) in user's timezone
    const userTimezone = user.timezone || "UTC";
    const now = new Date();
    const localDate = new Date(
      now.toLocaleString("en-US", { timeZone: userTimezone })
    );

    // Get the day of week (0 = Sunday, 6 = Saturday)
    const dayOfWeek = localDate.getDay();
    const daysToSubtract = dayOfWeek;

    const weekStart = new Date(localDate);
    weekStart.setDate(weekStart.getDate() - daysToSubtract);
    weekStart.setHours(0, 0, 0, 0);

    // Check if summary already exists for this week
    const existing = await getWeeklySummary(user.id, weekStart);
    if (existing) {
      return {
        success: false,
        error: "Weekly summary already exists for this week",
      };
    }

    return await generateUserWeeklySummary(user.id, weekStart);
  } catch (error) {
    console.error("Error triggering weekly summary:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to trigger weekly summary" };
  }
}
