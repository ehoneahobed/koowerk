"use server";

import { revalidatePath } from "next/cache";
import {
  recordUserActivity,
  updateUserStreak,
} from "@/lib/koowerk/activity-tracker";
import { checkAndAwardBadges } from "@/lib/koowerk/badges";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { streamChatProvider } from "@/lib/stream";
import {
  createCheckinSchema,
  reactToCheckinSchema,
} from "@/lib/validations/koowerk.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Creates a session-based check-in
 * Check-ins are now linked to focus sessions, allowing multiple check-ins per day for different sessions
 */
export async function createCheckin(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = createCheckinSchema.parse(data);

    // Verify pod exists and user is a member
    const pod = await prisma.pod.findUnique({
      where: { id: validated.podId },
      include: { members: true },
    });

    if (!pod) {
      return { success: false, error: "Pod not found" };
    }

    const isMember = pod.members.some((m) => m.userId === user.id);
    if (!isMember) {
      return { success: false, error: "You are not a member of this pod" };
    }

    // Verify focus session exists and belongs to the pod
    const session = await prisma.focusSession.findUnique({
      where: { id: validated.focusSessionId },
    });

    if (!session) {
      return { success: false, error: "Focus session not found" };
    }

    if (session.podId !== validated.podId) {
      return {
        success: false,
        error: "Focus session does not belong to this pod",
      };
    }

    // Check if user already checked in for this session
    const existingCheckin = await prisma.checkin.findFirst({
      where: {
        userId: user.id,
        focusSessionId: validated.focusSessionId,
      },
    });

    if (existingCheckin) {
      return {
        success: false,
        error: "You have already checked in for this session",
      };
    }

    // Create check-in
    const checkin = await prisma.checkin.create({
      data: {
        userId: user.id,
        podId: validated.podId,
        focusSessionId: validated.focusSessionId,
        message: validated.message,
      },
    });

    // Post to Stream Chat if channel exists
    if (pod.streamChannelId) {
      try {
        await streamChatProvider.sendMessage({
          channelId: pod.streamChannelId,
          userId: user.id,
          text: `✅ Check-in: ${validated.message}`,
        });
      } catch (streamError) {
        console.error("Error posting check-in to Stream:", streamError);
        // Continue - check-in is still saved
      }
    }

    // Record activity and update streak
    await recordUserActivity(user.id, "checkin");
    await updateUserStreak(user.id);
    await checkAndAwardBadges(user.id);

    revalidatePath(`/portal/pods/${validated.podId}`);
    revalidatePath("/portal");
    revalidatePath("/portal/analytics");

    return { success: true, data: { id: checkin.id } };
  } catch (error) {
    console.error("Error creating check-in:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create check-in" };
  }
}

/**
 * Gets check-ins for a pod or a specific focus session or flow instance
 */
export async function getCheckins(
  podId: string,
  options?: { focusSessionId?: string; flowInstanceId?: string; limit?: number }
) {
  const limit = options?.limit ?? 20;
  const where: {
    podId: string;
    focusSessionId?: string;
    flowInstanceId?: string;
  } = { podId };

  if (options?.focusSessionId) {
    where.focusSessionId = options.focusSessionId;
  }

  if (options?.flowInstanceId) {
    where.flowInstanceId = options.flowInstanceId;
  }

  const checkins = await prisma.checkin.findMany({
    where,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
      pod: {
        select: {
          id: true,
          name: true,
        },
      },
      focusSession: {
        select: {
          id: true,
          startedAt: true,
          duration: true,
        },
      },
      flowInstance: {
        select: {
          id: true,
          startedAt: true,
          flow: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      reactions: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
    },
  });

  return checkins.map((c) => ({
    id: c.id,
    message: c.message,
    createdAt: c.createdAt,
    user: c.user,
    pod: c.pod,
    focusSession: c.focusSession,
    flowInstance: c.flowInstance,
    reactions: c.reactions.map((r) => ({
      id: r.id,
      emoji: r.emoji,
      userId: r.userId,
      user: r.user,
      createdAt: r.createdAt,
    })),
  }));
}

/**
 * Gets check-ins for a specific focus session
 */
export async function getSessionCheckins(focusSessionId: string) {
  const checkins = await prisma.checkin.findMany({
    where: { focusSessionId },
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
      pod: {
        select: {
          id: true,
          name: true,
        },
      },
      focusSession: {
        select: {
          id: true,
          startedAt: true,
          duration: true,
        },
      },
      reactions: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
    },
  });

  return checkins.map((c) => ({
    id: c.id,
    message: c.message,
    createdAt: c.createdAt,
    user: c.user,
    pod: c.pod,
    focusSession: c.focusSession,
    reactions: c.reactions.map((r) => ({
      id: r.id,
      emoji: r.emoji,
      userId: r.userId,
      user: r.user,
      createdAt: r.createdAt,
    })),
  }));
}

/**
 * Gets streak history for visualization (last 7 days)
 */
export async function getStreakHistory(userId: string): Promise<
  Array<{
    date: Date;
    hasCheckin: boolean;
  }>
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  const _userTimezone = user?.timezone || "UTC";
  const history: Array<{ date: Date; hasCheckin: boolean }> = [];

  // Get last 7 days
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const checkins = await getUserCheckins(userId, date);
    history.push({
      date,
      hasCheckin: checkins.length > 0,
    });
  }

  return history;
}

/**
 * Gets user's check-ins for a specific date (for streak calculation)
 * Now returns sessions with check-ins rather than just check-ins
 */
export async function getUserCheckins(
  userId: string,
  date: Date
): Promise<
  Array<{
    id: string;
    podId: string;
    focusSessionId: string | null;
    createdAt: Date;
  }>
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  const userTimezone = user?.timezone || "UTC";
  const dateStart = new Date(
    new Date(date.toLocaleString("en-US", { timeZone: userTimezone })).setHours(
      0,
      0,
      0,
      0
    )
  );
  const dateEnd = new Date(dateStart.getTime() + 24 * 60 * 60 * 1000);

  const checkins = await prisma.checkin.findMany({
    where: {
      userId,
      createdAt: {
        gte: dateStart,
        lt: dateEnd,
      },
    },
    select: {
      id: true,
      podId: true,
      focusSessionId: true,
      createdAt: true,
    },
  });

  return checkins;
}

/**
 * Calculates the user's current streak
 * Streak is based on consecutive days with at least one session that has a check-in
 * This allows multiple sessions per day, but the streak counts days with any session check-in
 */
export async function getStreak(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });

  const userTimezone = user?.timezone || "UTC";
  let streak = 0;
  let currentDate = new Date();

  // Normalize current date to user's timezone
  const normalizeDate = (date: Date) => {
    const localDate = new Date(
      date.toLocaleString("en-US", { timeZone: userTimezone })
    );
    localDate.setHours(0, 0, 0, 0);
    return localDate;
  };

  const today = normalizeDate(currentDate);

  // Check today first - look for sessions with check-ins
  const todayCheckins = await getUserCheckins(userId, today);
  if (todayCheckins.length === 0) {
    // If no check-in today, check yesterday
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayCheckins = await getUserCheckins(userId, yesterday);
    if (yesterdayCheckins.length === 0) {
      return 0; // No streak if no session check-in today or yesterday
    }
    // Start counting from yesterday
    currentDate = yesterday;
    streak = 1;
  } else {
    streak = 1;
  }

  // Count backwards day by day
  const checkDate = new Date(currentDate);
  checkDate.setDate(checkDate.getDate() - 1);

  // Limit to 365 days to prevent infinite loops
  let daysChecked = 0;
  const maxDays = 365;

  while (daysChecked < maxDays) {
    const checkins = await getUserCheckins(userId, checkDate);
    if (checkins.length === 0) {
      break; // Streak broken
    }
    streak += 1;
    checkDate.setDate(checkDate.getDate() - 1);
    daysChecked += 1;
  }

  return streak;
}

/**
 * Gets shared focus sessions for a pod on a specific date
 */
async function getPodSharedSessions(
  podId: string,
  date: Date
): Promise<
  Array<{
    id: string;
    completed: boolean;
    participants: Array<{ userId: string }>;
  }>
> {
  const dateStart = new Date(date);
  dateStart.setHours(0, 0, 0, 0);
  const dateEnd = new Date(dateStart);
  dateEnd.setDate(dateEnd.getDate() + 1);

  const sessions = await prisma.focusSession.findMany({
    where: {
      podId,
      isShared: true,
      startedAt: {
        gte: dateStart,
        lt: dateEnd,
      },
    },
    include: {
      participants: {
        where: {
          leftAt: null, // Only active participants
        },
        select: {
          userId: true,
        },
      },
    },
  });

  return sessions.map((s) => ({
    id: s.id,
    completed: s.completed,
    participants: s.participants.map((p) => ({ userId: p.userId })),
  }));
}

/**
 * Calculates pod streak based on shared focus session completions
 * A "pod completion day" is when all active pod members completed a shared session together
 */
export async function getPodStreak(podId: string): Promise<number> {
  const pod = await prisma.pod.findUnique({
    where: { id: podId },
    include: {
      members: true,
    },
  });

  if (!pod || pod.members.length === 0) {
    return 0;
  }

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  // Check today first
  const todaySessions = await getPodSharedSessions(podId, currentDate);
  const todayCompleted = todaySessions.filter((s) => s.completed);

  // Check if all active members completed a session today
  const hasTodayCompletion = todayCompleted.some((session) => {
    const participantIds = new Set(session.participants.map((p) => p.userId));
    const activeMemberIds = new Set(pod.members.map((m) => m.userId));
    // Check if all active members participated
    return (
      activeMemberIds.size > 0 &&
      Array.from(activeMemberIds).every((id) => participantIds.has(id))
    );
  });

  if (hasTodayCompletion) {
    streak = 1;
  } else {
    // Check yesterday
    const yesterday = new Date(currentDate);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdaySessions = await getPodSharedSessions(podId, yesterday);
    const yesterdayCompleted = yesterdaySessions.filter((s) => s.completed);

    const hasYesterdayCompletion = yesterdayCompleted.some((session) => {
      const participantIds = new Set(session.participants.map((p) => p.userId));
      const activeMemberIds = new Set(pod.members.map((m) => m.userId));
      return (
        activeMemberIds.size > 0 &&
        Array.from(activeMemberIds).every((id) => participantIds.has(id))
      );
    });

    if (!hasYesterdayCompletion) {
      return 0; // No streak
    }
    currentDate = yesterday;
    streak = 1;
  }

  // Count backwards day by day
  const checkDate = new Date(currentDate);
  checkDate.setDate(checkDate.getDate() - 1);

  // Limit to 365 days
  let daysChecked = 0;
  const maxDays = 365;

  while (daysChecked < maxDays) {
    const sessions = await getPodSharedSessions(podId, checkDate);
    const completed = sessions.filter((s) => s.completed);

    const hasCompletion = completed.some((session) => {
      const participantIds = new Set(session.participants.map((p) => p.userId));
      const activeMemberIds = new Set(pod.members.map((m) => m.userId));
      return (
        activeMemberIds.size > 0 &&
        Array.from(activeMemberIds).every((id) => participantIds.has(id))
      );
    });

    if (!hasCompletion) {
      break; // Streak broken
    }

    streak += 1;
    checkDate.setDate(checkDate.getDate() - 1);
    daysChecked += 1;
  }

  return streak;
}

/**
 * Updates pod streak when a shared session is completed
 * This is called automatically when a shared session ends
 * Now also updates ritual completion count and other stats
 */
export async function updatePodStreak(podId: string): Promise<void> {
  // Update all pod ritual stats (completion count, streak, etc.)
  const { updatePodRitualStats } = await import("@/actions/koowerk/pods");
  await updatePodRitualStats(podId);

  // Revalidate paths after updating stats (this is safe here as it's called from actions, not during render)
  revalidatePath(`/portal/pods/${podId}`);
  revalidatePath("/portal");
}

/**
 * Gets pod activity feed (check-ins, session outcomes, etc.)
 */
export async function getPodActivity(podId: string, limit = 50) {
  // Get check-ins (session-linked or flow instance-linked)
  const checkins = await prisma.checkin.findMany({
    where: { podId },
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
      focusSession: {
        select: {
          id: true,
          startedAt: true,
          duration: true,
        },
      },
      flowInstance: {
        select: {
          id: true,
          startedAt: true,
          flow: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      reactions: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
    },
  });

  // Get session outcomes (from completed sessions with outcomes)
  const sessions = await prisma.focusSession.findMany({
    where: {
      podId,
      completed: true,
      outcome: { not: null },
    },
    take: limit,
    orderBy: { endedAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
      participants: {
        where: {
          outcome: { not: null },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
    },
  });

  // Combine and sort by date
  const activities: Array<{
    type: "checkin" | "session_outcome";
    id: string;
    userId: string;
    userName: string | null;
    userEmail: string;
    userImage: string | null;
    message?: string;
    outcome?: string;
    createdAt: Date;
    focusSessionId?: string;
    flowInstanceId?: string;
    reactions?: Array<{
      id: string;
      emoji: string;
      userId: string;
      user: {
        id: string;
        name: string | null;
        email: string;
        image: string | null;
      };
      createdAt: Date;
    }>;
  }> = [];

  // Add check-ins (with session or flow instance context)
  for (const checkin of checkins) {
    activities.push({
      type: "checkin",
      id: checkin.id,
      userId: checkin.user.id,
      userName: checkin.user.name,
      userEmail: checkin.user.email,
      userImage: checkin.user.image,
      message: checkin.message,
      createdAt: checkin.createdAt,
      // Include session or flow instance info if available
      focusSessionId: checkin.focusSessionId ?? undefined,
      flowInstanceId: checkin.flowInstanceId ?? undefined,
      reactions: checkin.reactions.map((r) => ({
        id: r.id,
        emoji: r.emoji,
        userId: r.userId,
        user: r.user,
        createdAt: r.createdAt,
      })),
    });
  }

  // Add session outcomes (from session creator)
  for (const session of sessions) {
    if (session.outcome) {
      activities.push({
        type: "session_outcome",
        id: `${session.id}-creator`,
        userId: session.user.id,
        userName: session.user.name,
        userEmail: session.user.email,
        userImage: session.user.image,
        outcome: session.outcome,
        createdAt: session.endedAt || session.startedAt,
      });
    }
  }

  // Add participant outcomes
  for (const session of sessions) {
    for (const participant of session.participants) {
      if (participant.outcome && participant.userId !== session.userId) {
        activities.push({
          type: "session_outcome",
          id: `${session.id}-${participant.userId}`,
          userId: participant.user.id,
          userName: participant.user.name,
          userEmail: participant.user.email,
          userImage: participant.user.image,
          outcome: participant.outcome,
          createdAt: session.endedAt || session.startedAt,
        });
      }
    }
  }

  // Sort by date (newest first)
  activities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  // Return limited results
  return activities.slice(0, limit);
}

/**
 * Toggles a reaction on a check-in (adds if doesn't exist, removes if exists)
 */
export async function reactToCheckin(
  data: unknown
): Promise<ActionResult<{ added: boolean }>> {
  try {
    const user = await requireAuth();
    const validated = reactToCheckinSchema.parse(data);
    const { checkinId, emoji } = validated;

    // Verify check-in exists
    const checkin = await prisma.checkin.findUnique({
      where: { id: checkinId },
    });

    if (!checkin) {
      return { success: false, error: "Check-in not found" };
    }

    // Check if reaction already exists
    const existingReaction = await prisma.checkinReaction.findUnique({
      where: {
        checkinId_userId_emoji: {
          checkinId,
          userId: user.id,
          emoji,
        },
      },
    });

    if (existingReaction) {
      // Remove reaction
      await prisma.checkinReaction.delete({
        where: {
          checkinId_userId_emoji: {
            checkinId,
            userId: user.id,
            emoji,
          },
        },
      });

      revalidatePath(`/portal/pods/${checkin.podId}`);
      return { success: true, data: { added: false } };
    }
    // Add reaction
    await prisma.checkinReaction.create({
      data: {
        checkinId,
        userId: user.id,
        emoji,
      },
    });

    revalidatePath(`/portal/pods/${checkin.podId}`);
    return { success: true, data: { added: true } };
  } catch (error) {
    console.error("Error toggling check-in reaction:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to toggle reaction" };
  }
}

/**
 * Gets reactions for a check-in with counts and user info
 */
export async function getCheckinReactions(checkinId: string) {
  const reactions = await prisma.checkinReaction.findMany({
    where: { checkinId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  // Group by emoji and count
  const reactionCounts: Record<
    string,
    {
      count: number;
      users: Array<{
        id: string;
        name: string | null;
        email: string;
        image: string | null;
      }>;
    }
  > = {};

  for (const reaction of reactions) {
    if (!reactionCounts[reaction.emoji]) {
      reactionCounts[reaction.emoji] = {
        count: 0,
        users: [],
      };
    }
    reactionCounts[reaction.emoji].count += 1;
    reactionCounts[reaction.emoji].users.push(reaction.user);
  }

  return {
    reactions,
    counts: reactionCounts,
  };
}
