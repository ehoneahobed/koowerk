"use server";

import { prisma } from "@/lib/prisma";

/**
 * Activity types that can be recorded
 */
export type ActivityType = "checkin" | "session";

/**
 * Records user activity for a specific date
 * Normalizes the date to the user's timezone
 */
export async function recordUserActivity(
  userId: string,
  activityType: ActivityType
): Promise<void> {
  // Get user timezone
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  const userTimezone = user?.timezone || "UTC";

  // Normalize current date to user's timezone (start of day)
  const now = new Date();
  const localDate = new Date(
    now.toLocaleString("en-US", { timeZone: userTimezone })
  );
  localDate.setHours(0, 0, 0, 0);

  // Get or create activity record for this date
  const existingActivity = await prisma.userActivity.findUnique({
    where: {
      userId_activityDate: {
        userId,
        activityDate: localDate,
      },
    },
  });

  if (existingActivity) {
    // Update existing activity
    const updates: {
      hasCheckin?: boolean;
      hasSession?: boolean;
      activityScore?: number;
    } = {};

    if (activityType === "checkin") {
      updates.hasCheckin = true;
    } else if (activityType === "session") {
      updates.hasSession = true;
    }

    // Recalculate activity score
    updates.activityScore = calculateActivityScore({
      hasCheckin:
        activityType === "checkin" ? true : existingActivity.hasCheckin,
      hasSession:
        activityType === "session" ? true : existingActivity.hasSession,
    });

    await prisma.userActivity.update({
      where: { id: existingActivity.id },
      data: updates,
    });
  } else {
    // Create new activity record
    const hasCheckin = activityType === "checkin";
    const hasSession = activityType === "session";
    const activityScore = calculateActivityScore({ hasCheckin, hasSession });

    await prisma.userActivity.create({
      data: {
        userId,
        activityDate: localDate,
        hasCheckin,
        hasSession,
        activityScore,
      },
    });
  }

  // Update user's last activity date
  await prisma.user.update({
    where: { id: userId },
    data: { lastActivityDate: localDate },
  });
}

/**
 * Calculates activity score based on activity types
 * checkin = 1 point, session = 2 points
 */
function calculateActivityScore(data: {
  hasCheckin: boolean;
  hasSession: boolean;
}): number {
  let score = 0;
  if (data.hasCheckin) {
    score += 1;
  }
  if (data.hasSession) {
    score += 2;
  }
  return score;
}

/**
 * Updates user streak based on activity records
 * Streak is consecutive days with activityScore > 0
 */
export async function updateUserStreak(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  const userTimezone = user?.timezone || "UTC";

  // Normalize current date to user's timezone
  const now = new Date();
  const localDate = new Date(
    now.toLocaleString("en-US", { timeZone: userTimezone })
  );
  localDate.setHours(0, 0, 0, 0);

  // Get all activities ordered by date (descending)
  const activities = await prisma.userActivity.findMany({
    where: {
      userId,
      activityScore: { gt: 0 },
    },
    orderBy: {
      activityDate: "desc",
    },
  });

  if (activities.length === 0) {
    // No activity, reset streak
    await prisma.user.update({
      where: { id: userId },
      data: {
        currentStreak: 0,
      },
    });
    return;
  }

  // Check if today has activity
  const todayActivity = activities.find(
    (a) =>
      a.activityDate.getTime() === localDate.getTime() ||
      (a.activityDate.getTime() < localDate.getTime() &&
        a.activityDate.getTime() >= localDate.getTime() - 24 * 60 * 60 * 1000)
  );

  let streak = 0;
  const checkDate = todayActivity ? localDate : new Date(localDate);
  if (!todayActivity) {
    // If no activity today, check yesterday
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Count consecutive days with activity
  for (const activity of activities) {
    const activityDate = new Date(activity.activityDate);
    activityDate.setHours(0, 0, 0, 0);

    const checkDateNormalized = new Date(checkDate);
    checkDateNormalized.setHours(0, 0, 0, 0);

    // Check if this activity is for the date we're checking
    if (activityDate.getTime() === checkDateNormalized.getTime()) {
      streak += 1;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (activityDate.getTime() < checkDateNormalized.getTime()) {
      // Gap found, streak broken
      break;
    }
  }

  // Get current longest streak
  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { longestStreak: true },
  });

  const longestStreak = Math.max(streak, currentUser?.longestStreak || 0);

  // Update user streak
  await prisma.user.update({
    where: { id: userId },
    data: {
      currentStreak: streak,
      longestStreak,
    },
  });
}

/**
 * Gets activity history for a user (for calendar visualization)
 * Returns array of dates with activity data
 */
export async function getActivityHistory(
  userId: string,
  days = 365
): Promise<
  Array<{
    date: Date;
    hasCheckin: boolean;
    hasSession: boolean;
    activityScore: number;
  }>
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  const userTimezone = user?.timezone || "UTC";

  // Calculate start date
  const now = new Date();
  const localDate = new Date(
    now.toLocaleString("en-US", { timeZone: userTimezone })
  );
  localDate.setHours(0, 0, 0, 0);
  const startDate = new Date(localDate);
  startDate.setDate(startDate.getDate() - days);

  // Get activities in range
  const activities = await prisma.userActivity.findMany({
    where: {
      userId,
      activityDate: {
        gte: startDate,
        lte: localDate,
      },
    },
    orderBy: {
      activityDate: "asc",
    },
  });

  // Create a map for quick lookup
  const activityMap = new Map<string, (typeof activities)[0]>();
  for (const activity of activities) {
    const key = activity.activityDate.toISOString().split("T")[0];
    activityMap.set(key, activity);
  }

  // Build result array for all days in range
  const result: Array<{
    date: Date;
    hasCheckin: boolean;
    hasSession: boolean;
    activityScore: number;
  }> = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    const key = date.toISOString().split("T")[0];
    const activity = activityMap.get(key);

    result.push({
      date,
      hasCheckin: activity?.hasCheckin ?? false,
      hasSession: activity?.hasSession ?? false,
      activityScore: activity?.activityScore || 0,
    });
  }

  return result;
}

/**
 * Checks if a session participant joined for at least 50% of the session duration
 */
export async function didParticipantJoinForHalfDuration(
  sessionId: string,
  userId: string
): Promise<boolean> {
  const session = await prisma.focusSession.findUnique({
    where: { id: sessionId },
    select: {
      duration: true,
      sessionStartedAt: true,
      endedAt: true,
      participants: {
        where: { userId },
        select: {
          joinedAt: true,
          leftAt: true,
        },
      },
    },
  });

  if (!session || session.participants.length === 0) {
    return false;
  }

  const participant = session.participants[0];
  const _sessionDuration = session.duration * 60; // Convert to seconds
  const endTime = session.endedAt || new Date();
  const actualDuration =
    (endTime.getTime() - session.sessionStartedAt.getTime()) / 1000;

  const participantDuration = participant.leftAt
    ? (participant.leftAt.getTime() - participant.joinedAt.getTime()) / 1000
    : (endTime.getTime() - participant.joinedAt.getTime()) / 1000;

  // Check if participant was present for at least 50% of the session
  return participantDuration >= actualDuration * 0.5;
}
