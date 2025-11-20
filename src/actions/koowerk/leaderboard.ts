"use server";

import { prisma } from "@/lib/prisma";

/**
 * Leaderboard types
 */
export type LeaderboardType = "streak" | "sessions" | "minutes" | "composite";

/**
 * Time period for leaderboard
 */
export type LeaderboardPeriod = "all-time" | "month" | "week";

/**
 * Leaderboard entry
 */
export type LeaderboardEntry = {
  rank: number;
  userId: string;
  name: string;
  image: string | null;
  value: number;
  badgeCount: number;
};

/**
 * Gets leaderboard for a specific type and period
 */
export async function getLeaderboard(
  type: LeaderboardType,
  period: LeaderboardPeriod = "all-time",
  limit = 100
): Promise<LeaderboardEntry[]> {
  const now = new Date();
  let startDate: Date | null = null;

  // Calculate start date based on period
  switch (period) {
    case "week":
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 7);
      break;
    case "month":
      startDate = new Date(now);
      startDate.setMonth(startDate.getMonth() - 1);
      break;
    default:
      startDate = null;
      break;
  }

  let users: Array<{
    id: string;
    name: string;
    image: string | null;
    value: number;
    badgeCount: number;
  }> = [];

  switch (type) {
    case "streak": {
      const whereClause = startDate
        ? {
            lastActivityDate: {
              gte: startDate,
            },
          }
        : {};

      const userData = await prisma.user.findMany({
        where: {
          ...whereClause,
          currentStreak: { gt: 0 },
        },
        select: {
          id: true,
          name: true,
          image: true,
          currentStreak: true,
          badges: {
            select: { id: true },
          },
        },
        orderBy: {
          currentStreak: "desc",
        },
        take: limit,
      });

      users = userData.map((user) => ({
        id: user.id,
        name: user.name,
        image: user.image,
        value: user.currentStreak,
        badgeCount: user.badges.length,
      }));
      break;
    }

    case "sessions": {
      if (startDate) {
        // Get users with sessions in the period
        const sessionData = await prisma.focusSession.groupBy({
          by: ["userId"],
          where: {
            completed: true,
            endedAt: {
              gte: startDate,
            },
          },
          _count: {
            id: true,
          },
          orderBy: {
            _count: {
              id: "desc",
            },
          },
          take: limit,
        });

        const userIds = sessionData.map((s) => s.userId);
        const userData = await prisma.user.findMany({
          where: {
            id: { in: userIds },
          },
          select: {
            id: true,
            name: true,
            image: true,
            badges: {
              select: { id: true },
            },
          },
        });

        const sessionCountMap = new Map(
          sessionData.map((s) => [s.userId, s._count.id])
        );

        users = userData.map((user) => ({
          id: user.id,
          name: user.name,
          image: user.image,
          value: sessionCountMap.get(user.id) || 0,
          badgeCount: user.badges.length,
        }));

        // Sort by session count
        users.sort((a, b) => b.value - a.value);
      } else {
        // All-time: use totalCompletedSessions
        const userData = await prisma.user.findMany({
          where: {
            totalCompletedSessions: { gt: 0 },
          },
          select: {
            id: true,
            name: true,
            image: true,
            totalCompletedSessions: true,
            badges: {
              select: { id: true },
            },
          },
          orderBy: {
            totalCompletedSessions: "desc",
          },
          take: limit,
        });

        users = userData.map((user) => ({
          id: user.id,
          name: user.name,
          image: user.image,
          value: user.totalCompletedSessions,
          badgeCount: user.badges.length,
        }));
      }
      break;
    }

    case "minutes": {
      if (startDate) {
        // Get users with sessions in the period and sum their minutes
        const sessionData = await prisma.focusSession.groupBy({
          by: ["userId"],
          where: {
            completed: true,
            endedAt: {
              gte: startDate,
            },
          },
          _sum: {
            duration: true,
          },
          orderBy: {
            _sum: {
              duration: "desc",
            },
          },
          take: limit,
        });

        const userIds = sessionData.map((s) => s.userId);
        const userData = await prisma.user.findMany({
          where: {
            id: { in: userIds },
          },
          select: {
            id: true,
            name: true,
            image: true,
            badges: {
              select: { id: true },
            },
          },
        });

        const minutesMap = new Map(
          sessionData.map((s) => [s.userId, s._sum.duration || 0])
        );

        users = userData.map((user) => ({
          id: user.id,
          name: user.name,
          image: user.image,
          value: minutesMap.get(user.id) || 0,
          badgeCount: user.badges.length,
        }));

        // Sort by minutes
        users.sort((a, b) => b.value - a.value);
      } else {
        // All-time: use totalFocusMinutes
        const userData = await prisma.user.findMany({
          where: {
            totalFocusMinutes: { gt: 0 },
          },
          select: {
            id: true,
            name: true,
            image: true,
            totalFocusMinutes: true,
            badges: {
              select: { id: true },
            },
          },
          orderBy: {
            totalFocusMinutes: "desc",
          },
          take: limit,
        });

        users = userData.map((user) => ({
          id: user.id,
          name: user.name,
          image: user.image,
          value: user.totalFocusMinutes,
          badgeCount: user.badges.length,
        }));
      }
      break;
    }

    case "composite": {
      // Composite score: weighted combination of streak, sessions, and minutes
      // Formula: (streak * 10) + (sessions * 5) + (minutes / 10)
      const userData = await prisma.user.findMany({
        where: {
          OR: [
            { currentStreak: { gt: 0 } },
            { totalCompletedSessions: { gt: 0 } },
            { totalFocusMinutes: { gt: 0 } },
          ],
        },
        select: {
          id: true,
          name: true,
          image: true,
          currentStreak: true,
          totalCompletedSessions: true,
          totalFocusMinutes: true,
          badges: {
            select: { id: true },
          },
        },
        take: limit * 2, // Get more to filter and sort
      });

      users = userData
        .map((user) => {
          const compositeScore =
            user.currentStreak * 10 +
            user.totalCompletedSessions * 5 +
            user.totalFocusMinutes / 10;

          return {
            id: user.id,
            name: user.name,
            image: user.image,
            value: Math.round(compositeScore),
            badgeCount: user.badges.length,
          };
        })
        .filter((u) => u.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, limit);
      break;
    }
    default: {
      // No-op for unknown types
      break;
    }
  }

  // Add ranks
  return users.map((user, index) => ({
    rank: index + 1,
    userId: user.id,
    name: user.name,
    image: user.image,
    value: user.value,
    badgeCount: user.badgeCount,
  }));
}

/**
 * Gets a user's rank in a specific leaderboard
 */
export async function getUserRank(
  userId: string,
  type: LeaderboardType,
  period: LeaderboardPeriod = "all-time"
): Promise<number | null> {
  const leaderboard = await getLeaderboard(type, period, 1000);
  const userIndex = leaderboard.findIndex((entry) => entry.userId === userId);

  if (userIndex === -1) {
    return null;
  }

  return leaderboard[userIndex].rank;
}

/**
 * Gets leaderboard stats (total users, etc.)
 */
export async function getLeaderboardStats(): Promise<{
  totalUsers: number;
  activeUsers: number; // Users with activity in last 30 days
}> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [totalUsers, activeUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({
      where: {
        lastActivityDate: {
          gte: thirtyDaysAgo,
        },
      },
    }),
  ]);

  return {
    totalUsers,
    activeUsers,
  };
}
