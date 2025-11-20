"use server";

import { prisma } from "@/lib/prisma";
import { BADGE_DEFINITIONS, type BadgeType } from "./badge-definitions";

type UserBadgeData = {
  id: string;
  createdAt: Date;
  currentStreak: number;
  longestStreak: number;
  totalCompletedSessions: number;
  totalFocusMinutes: number;
  badges: Array<{ type: string }>;
};

/**
 * Checks first activity badges (checkin and session)
 */
async function checkFirstActivityBadges(
  userId: string,
  earnedBadgeTypes: Set<string>,
  user: UserBadgeData
): Promise<BadgeType[]> {
  const badges: BadgeType[] = [];

  if (!earnedBadgeTypes.has("first_checkin")) {
    const checkinCount = await prisma.checkin.count({
      where: { userId },
    });
    if (checkinCount >= 1) {
      badges.push("first_checkin");
    }
  }

  if (
    !earnedBadgeTypes.has("first_session") &&
    user.totalCompletedSessions >= 1
  ) {
    badges.push("first_session");
  }

  return badges;
}

/**
 * Checks streak-based badges
 */
function checkStreakBadges(
  earnedBadgeTypes: Set<string>,
  currentStreak: number,
  longestStreak: number
): BadgeType[] {
  const badges: BadgeType[] = [];
  const streakValues = [
    { threshold: 7, type: "streak_7" as const },
    { threshold: 30, type: "streak_30" as const },
    { threshold: 100, type: "streak_100" as const },
  ];

  for (const { threshold, type } of streakValues) {
    if (
      !earnedBadgeTypes.has(type) &&
      (currentStreak >= threshold || longestStreak >= threshold)
    ) {
      badges.push(type);
    }
  }

  return badges;
}

/**
 * Checks session count-based badges
 */
function checkSessionCountBadges(
  earnedBadgeTypes: Set<string>,
  totalCompletedSessions: number
): BadgeType[] {
  const badges: BadgeType[] = [];
  const sessionThresholds = [
    { threshold: 10, type: "sessions_10" as const },
    { threshold: 50, type: "sessions_50" as const },
    { threshold: 100, type: "sessions_100" as const },
  ];

  for (const { threshold, type } of sessionThresholds) {
    if (!earnedBadgeTypes.has(type) && totalCompletedSessions >= threshold) {
      badges.push(type);
    }
  }

  return badges;
}

/**
 * Checks focus minutes-based badges
 */
function checkMinutesBadges(
  earnedBadgeTypes: Set<string>,
  totalFocusMinutes: number
): BadgeType[] {
  const badges: BadgeType[] = [];
  const minuteThresholds = [
    { threshold: 1000, type: "minutes_1000" as const },
    { threshold: 5000, type: "minutes_5000" as const },
  ];

  for (const { threshold, type } of minuteThresholds) {
    if (!earnedBadgeTypes.has(type) && totalFocusMinutes >= threshold) {
      badges.push(type);
    }
  }

  return badges;
}

/**
 * Checks early adopter badge
 */
function checkEarlyAdopterBadge(
  earnedBadgeTypes: Set<string>,
  createdAt: Date
): BadgeType[] {
  if (earnedBadgeTypes.has("early_adopter")) {
    return [];
  }

  const launchDate = new Date("2025-01-01"); // Adjust this to your actual launch date
  const oneMonthAfterLaunch = new Date(launchDate);
  oneMonthAfterLaunch.setMonth(oneMonthAfterLaunch.getMonth() + 1);

  if (createdAt >= launchDate && createdAt <= oneMonthAfterLaunch) {
    return ["early_adopter"];
  }

  return [];
}

/**
 * Checks and awards badges based on user activity
 * Idempotent - won't award the same badge twice
 */
export async function checkAndAwardBadges(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      createdAt: true,
      currentStreak: true,
      longestStreak: true,
      totalCompletedSessions: true,
      totalFocusMinutes: true,
      badges: {
        select: { type: true },
      },
    },
  });

  if (!user) {
    return;
  }

  // Get already earned badges
  const earnedBadgeTypes = new Set(
    user.badges.map((badge) => badge.type as BadgeType)
  );

  // Check all badge categories
  const [
    firstActivityBadges,
    streakBadges,
    sessionBadges,
    minutesBadges,
    earlyAdopterBadge,
  ] = await Promise.all([
    checkFirstActivityBadges(userId, earnedBadgeTypes, user),
    Promise.resolve(
      checkStreakBadges(
        earnedBadgeTypes,
        user.currentStreak,
        user.longestStreak
      )
    ),
    Promise.resolve(
      checkSessionCountBadges(earnedBadgeTypes, user.totalCompletedSessions)
    ),
    Promise.resolve(
      checkMinutesBadges(earnedBadgeTypes, user.totalFocusMinutes)
    ),
    Promise.resolve(checkEarlyAdopterBadge(earnedBadgeTypes, user.createdAt)),
  ]);

  const badgesToAward = [
    ...firstActivityBadges,
    ...streakBadges,
    ...sessionBadges,
    ...minutesBadges,
    ...earlyAdopterBadge,
  ];

  // Award badges
  if (badgesToAward.length > 0) {
    await prisma.badge.createMany({
      data: badgesToAward.map((type) => ({
        userId,
        type,
      })),
      skipDuplicates: true,
    });
  }
}

/**
 * Gets all badges for a user
 */
export async function getUserBadges(userId: string): Promise<
  Array<{
    id: string;
    type: BadgeType;
    earnedAt: Date;
    name: string;
    description: string;
  }>
> {
  const badges = await prisma.badge.findMany({
    where: { userId },
    orderBy: { earnedAt: "desc" },
  });

  return badges.map((badge) => ({
    id: badge.id,
    type: badge.type as BadgeType,
    earnedAt: badge.earnedAt,
    name: BADGE_DEFINITIONS[badge.type as BadgeType]?.name || badge.type,
    description: BADGE_DEFINITIONS[badge.type as BadgeType]?.description || "",
  }));
}

/**
 * Gets badge count for a user
 */
export async function getUserBadgeCount(userId: string): Promise<number> {
  return await prisma.badge.count({
    where: { userId },
  });
}
