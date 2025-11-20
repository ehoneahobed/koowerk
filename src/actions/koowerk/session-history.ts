"use server";

import { prisma } from "@/lib/prisma";

/**
 * Gets POD-specific session history
 */
export async function getPodSessionHistory(
  podId: string,
  period: "day" | "week" | "month" = "week"
) {
  return await getSessionHistory(podId, period);
}

/**
 * Gets global session history (all PODs)
 */
export async function getGlobalSessionHistory(
  period: "day" | "week" | "month" = "week"
) {
  return await getSessionHistory(null, period);
}

/**
 * Gets detailed participant data for a session
 */
export async function getSessionParticipantData(sessionId: string) {
  const session = await prisma.focusSession.findUnique({
    where: { id: sessionId },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  return session.participants.map((p) => {
    const joinedAt = p.joinedAt.getTime();
    const leftAt =
      p.leftAt?.getTime() ?? session.endedAt?.getTime() ?? Date.now();
    const sessionDuration = session.duration * 60 * 1000; // Convert to milliseconds
    const participationDuration = leftAt - joinedAt;
    const participationPercentage =
      (participationDuration / sessionDuration) * 100;

    return {
      userId: p.userId,
      userName: p.user.name,
      userImage: p.user.image,
      userEmail: p.user.email,
      joinedAt: p.joinedAt,
      leftAt: p.leftAt,
      isActive: p.isActive,
      phasesCompleted: p.phasesCompleted,
      participationPercentage: Math.round(participationPercentage),
      participationDuration: Math.round(participationDuration / 1000 / 60), // in minutes
      outcome: p.outcome,
      lastActivityAt: p.lastActivityAt,
    };
  });
}

/**
 * Helper function to get session history
 */
async function getSessionHistory(
  podId: string | null,
  period: "day" | "week" | "month" = "week"
): Promise<
  Array<{
    sessionDate: Date;
    sessionCount: number;
    totalParticipants: number;
    averageDuration: number;
  }>
> {
  const now = new Date();
  let startDate: Date;
  let groupBy: "day" | "week" | "month";

  switch (period) {
    case "day":
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
      groupBy = "day";
      break;
    case "week":
      startDate = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000); // Last 12 weeks
      groupBy = "week";
      break;
    case "month":
      startDate = new Date(now.getTime() - 12 * 30 * 24 * 60 * 60 * 1000); // Last 12 months
      groupBy = "month";
      break;
    default:
      startDate = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000); // Default to last 12 weeks
      groupBy = "week";
      break;
  }

  const sessions = await prisma.focusSession.findMany({
    where: {
      podId: podId || undefined,
      startedAt: { gte: startDate },
      completed: true,
    },
    include: {
      participants: true,
    },
  });

  // Group sessions by period
  const grouped = new Map<string, typeof sessions>();
  for (const session of sessions) {
    let key: string;
    const sessionDate = new Date(session.startedAt);

    switch (groupBy) {
      case "day":
        key = sessionDate.toISOString().split("T")[0] ?? "";
        break;
      case "week": {
        const weekStart = new Date(sessionDate);
        weekStart.setDate(sessionDate.getDate() - sessionDate.getDay());
        key = weekStart.toISOString().split("T")[0] ?? "";
        break;
      }
      case "month":
        key = `${sessionDate.getFullYear()}-${String(sessionDate.getMonth() + 1).padStart(2, "0")}`;
        break;
      default:
        key = sessionDate.toISOString().split("T")[0] ?? "";
        break;
    }

    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)?.push(session);
  }

  // Calculate stats for each group
  return Array.from(grouped.entries())
    .map(([dateStr, groupSessions]) => {
      const totalParticipants = new Set(
        groupSessions.flatMap((s) => s.participants.map((p) => p.userId))
      ).size;
      const totalDuration = groupSessions.reduce(
        (sum, s) => sum + s.duration,
        0
      );
      const averageDuration =
        groupSessions.length > 0 ? totalDuration / groupSessions.length : 0;

      return {
        sessionDate: new Date(dateStr),
        sessionCount: groupSessions.length,
        totalParticipants,
        averageDuration: Math.round(averageDuration),
      };
    })
    .sort((a, b) => a.sessionDate.getTime() - b.sessionDate.getTime());
}
