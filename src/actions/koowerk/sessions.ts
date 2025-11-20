"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { updatePodStreak } from "@/actions/koowerk/checkins";
import type { Prisma } from "@/generated/prisma";
import {
  didParticipantJoinForHalfDuration,
  recordUserActivity,
  updateUserStreak,
} from "@/lib/koowerk/activity-tracker";
import { checkAndAwardBadges } from "@/lib/koowerk/badges";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { streamChatProvider } from "@/lib/stream/stream-chat";
import {
  endSessionSchema,
  joinSessionSchema,
  startSessionSchema,
  submitOutcomeSchema,
} from "@/lib/validations/koowerk.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Starts a focus session (solo or shared)
 */
export async function startSession(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = startSessionSchema.parse(data);

    // If it's a shared session, use startSharedSession instead
    if (validated.isShared && validated.podId) {
      return await startSharedSession(data);
    }

    // Get POD defaults if podId is provided
    let podDefaults: {
      focusMusicUrl: string | null;
      todayRitualFocusTrack: string | null;
      todayRitualPrompt: string | null;
      todayRitualIntention: string | null;
    } | null = null;
    if (validated.podId) {
      const pod = await prisma.pod.findUnique({
        where: { id: validated.podId },
        select: {
          focusMusicUrl: true,
          todayRitualFocusTrack: true,
          todayRitualPrompt: true,
          todayRitualIntention: true,
        },
      });
      podDefaults = pod;
    }

    // Solo session - use session-specific settings or fall back to POD defaults
    const session = await prisma.focusSession.create({
      data: {
        userId: user.id,
        podId: validated.podId || null,
        duration: Number.parseInt(validated.duration, 10),
        startedAt: new Date(),
        sessionStartedAt: new Date(),
        completed: false,
        isShared: false,
        focusMusicUrl:
          validated.focusMusicUrl ?? podDefaults?.focusMusicUrl ?? null,
        ritualFocusTrack:
          validated.ritualFocusTrack ??
          podDefaults?.todayRitualFocusTrack ??
          null,
        ritualPrompt:
          validated.ritualPrompt ?? podDefaults?.todayRitualPrompt ?? null,
        ritualIntention:
          validated.ritualIntention ??
          podDefaults?.todayRitualIntention ??
          null,
      },
    });

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");

    return { success: true, data: { id: session.id } };
  } catch (error) {
    console.error("Error starting session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to start session" };
  }
}

/**
 * Starts a shared focus session for a pod
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex session initialization logic required
export async function startSharedSession(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = startSessionSchema.parse(data);

    if (!validated.podId) {
      return {
        success: false,
        error: "Pod ID is required for shared sessions",
      };
    }

    // Check if user is a member of the pod
    const podMember = await prisma.podMember.findUnique({
      where: {
        userId_podId: {
          userId: user.id,
          podId: validated.podId,
        },
      },
      include: {
        pod: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!podMember) {
      return { success: false, error: "You are not a member of this pod" };
    }

    // Check if pod already has an active session
    if (podMember.pod.activeFocusSessionId) {
      const activeSession = await prisma.focusSession.findUnique({
        where: { id: podMember.pod.activeFocusSessionId },
      });

      if (activeSession && !activeSession.completed) {
        return {
          success: false,
          error: "Pod already has an active focus session",
        };
      }
    }

    const now = new Date();
    const duration = Number.parseInt(validated.duration, 10);

    // Get POD defaults for shared session
    const podDefaults = {
      focusMusicUrl: podMember.pod.focusMusicUrl,
      todayRitualFocusTrack: podMember.pod.todayRitualFocusTrack,
      todayRitualPrompt: podMember.pod.todayRitualPrompt,
      todayRitualIntention: podMember.pod.todayRitualIntention,
    };

    // Create shared session - use session-specific settings or fall back to POD defaults
    const session = await prisma.focusSession.create({
      data: {
        userId: user.id,
        podId: validated.podId,
        duration,
        startedAt: now,
        sessionStartedAt: now,
        completed: false,
        isShared: true,
        focusMusicUrl:
          validated.focusMusicUrl ?? podDefaults.focusMusicUrl ?? null,
        ritualFocusTrack:
          validated.ritualFocusTrack ??
          podDefaults.todayRitualFocusTrack ??
          null,
        ritualPrompt:
          validated.ritualPrompt ?? podDefaults.todayRitualPrompt ?? null,
        ritualIntention:
          validated.ritualIntention ?? podDefaults.todayRitualIntention ?? null,
        participants: {
          create: {
            userId: user.id,
            joinedAt: now,
          },
        },
      },
    });

    // Update pod with active session
    await prisma.pod.update({
      where: { id: validated.podId },
      data: { activeFocusSessionId: session.id },
    });

    // Send notification to pod chat
    if (podMember.pod.streamChannelId) {
      try {
        await streamChatProvider.sendSessionNotification(
          podMember.pod.streamChannelId,
          user.id,
          user.name || "Someone",
          duration
        );
      } catch (streamError) {
        console.error("Error sending session notification:", streamError);
        // Continue even if Stream Chat fails
      }
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    revalidatePath(`/portal/pods/${validated.podId}`);

    return { success: true, data: { id: session.id } };
  } catch (error) {
    console.error("Error starting shared session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to start shared session" };
  }
}

/**
 * Ends a focus session
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex session ending logic required
export async function endSession(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = endSessionSchema.parse(data);

    const session = await prisma.focusSession.findUnique({
      where: { id: validated.sessionId },
      include: {
        pod: true,
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!session) {
      return { success: false, error: "Session not found" };
    }

    // For shared sessions, check if user is a participant
    // For solo sessions, check if user is the creator
    if (session.isShared) {
      const participant = session.participants.find(
        (p) => p.userId === user.id && !p.leftAt
      );
      if (!participant) {
        return {
          success: false,
          error: "You are not a participant in this session",
        };
      }
    } else if (session.userId !== user.id) {
      return { success: false, error: "Unauthorized" };
    }

    if (session.completed) {
      return { success: false, error: "Session already completed" };
    }

    const now = new Date();
    let sessionCompleted = false;
    const usersToTrack: string[] = [];

    // If this is a shared session and the creator is ending it, mark all participants as left
    if (session.isShared && session.userId === user.id) {
      const transactionOps: Prisma.PrismaPromise<unknown>[] = [
        // Mark session as completed
        prisma.focusSession.update({
          where: { id: validated.sessionId },
          data: {
            endedAt: now,
            completed: true,
          },
        }),
        // Mark all active participants as left
        prisma.focusSessionParticipant.updateMany({
          where: {
            sessionId: validated.sessionId,
            leftAt: null,
          },
          data: {
            leftAt: now,
          },
        }),
      ];
      // Clear pod's active session if applicable
      if (session.podId) {
        transactionOps.push(
          prisma.pod.update({
            where: { id: session.podId },
            data: { activeFocusSessionId: null },
          })
        );
      }
      await prisma.$transaction(transactionOps);

      sessionCompleted = true;
      // Track activity for creator
      usersToTrack.push(session.userId);

      // Check participants who joined for at least 50% of duration
      for (const participant of session.participants) {
        if (!participant.leftAt) {
          // Participant was active when session ended
          const joinedForHalf = await didParticipantJoinForHalfDuration(
            validated.sessionId,
            participant.userId
          );
          if (joinedForHalf) {
            usersToTrack.push(participant.userId);
          }
        }
      }

      // Update pod streak if session was completed
      if (session.podId) {
        await updatePodStreak(session.podId);
      }
    } else if (session.isShared) {
      // Participant leaving early - just mark them as left
      await prisma.focusSessionParticipant.updateMany({
        where: {
          sessionId: validated.sessionId,
          userId: user.id,
          leftAt: null,
        },
        data: {
          leftAt: now,
        },
      });
    } else {
      // Solo session
      await prisma.focusSession.update({
        where: { id: validated.sessionId },
        data: {
          endedAt: now,
          completed: true,
        },
      });
      sessionCompleted = true;
      usersToTrack.push(session.userId);
    }

    // Track activity and update statistics for users who completed/participated
    if (sessionCompleted) {
      for (const userId of usersToTrack) {
        // Record activity
        await recordUserActivity(userId, "session");

        // Update user totals
        await prisma.user.update({
          where: { id: userId },
          data: {
            totalCompletedSessions: {
              increment: 1,
            },
            totalFocusMinutes: {
              increment: session.duration,
            },
          },
        });

        // Update streak and check badges
        await updateUserStreak(userId);
        await checkAndAwardBadges(userId);
      }
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    revalidatePath("/portal/analytics");
    if (session.podId) {
      revalidatePath(`/portal/pods/${session.podId}`);
    }

    return { success: true, data: { id: validated.sessionId } };
  } catch (error) {
    console.error("Error ending session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to end session" };
  }
}

/**
 * Gets user's session history
 */
export async function getUserSessions(
  userId: string,
  limit = 20
): Promise<
  Array<{
    id: string;
    duration: number;
    startedAt: Date;
    endedAt: Date | null;
    completed: boolean;
    podId: string | null;
    pod: { name: string } | null;
  }>
> {
  const sessions = await prisma.focusSession.findMany({
    where: { userId },
    take: limit,
    orderBy: { startedAt: "desc" },
    include: {
      pod: {
        select: {
          name: true,
        },
      },
    },
  });

  return sessions.map((s) => ({
    id: s.id,
    duration: s.duration,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    completed: s.completed,
    podId: s.podId,
    pod: s.pod,
  }));
}

/**
 * Gets session statistics for a user
 */
export async function getSessionStats(
  userId: string,
  period: "week" | "month" | "all" = "week"
): Promise<{
  totalSessions: number;
  totalMinutes: number;
  completedSessions: number;
  averageDuration: number;
}> {
  const now = new Date();
  let startDate: Date;

  switch (period) {
    case "week":
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "month":
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    default:
      startDate = new Date(0);
      break;
  }

  const sessions = await prisma.focusSession.findMany({
    where: {
      userId,
      startedAt: { gte: startDate },
      completed: true,
    },
  });

  const totalSessions = sessions.length;
  const totalMinutes = sessions.reduce((sum, s) => sum + s.duration, 0);
  const completedSessions = sessions.filter((s) => s.completed).length;
  const averageDuration =
    completedSessions > 0 ? Math.round(totalMinutes / completedSessions) : 0;

  return {
    totalSessions,
    totalMinutes,
    completedSessions,
    averageDuration,
  };
}

/**
 * Joins an existing shared focus session
 * Automatically leaves current session if user is already in one
 */
export async function joinSharedSession(data: unknown): Promise<
  ActionResult<{
    id: string;
    remainingSeconds: number;
    leftPreviousSession?: boolean;
    previousSessionId?: string;
  }>
> {
  try {
    const user = await requireAuth();
    const validated = joinSessionSchema.parse(data);

    // Check if user is already in an active session
    const currentParticipant = await prisma.focusSessionParticipant.findFirst({
      where: {
        userId: user.id,
        leftAt: null,
        session: {
          isShared: true,
          completed: false,
          id: { not: validated.sessionId }, // Don't count if it's the same session
        },
      },
      include: {
        session: true,
      },
    });

    let leftPreviousSession = false;
    let previousSessionId: string | undefined;

    // If user is in another session, leave it first
    if (currentParticipant) {
      previousSessionId = currentParticipant.sessionId;
      await prisma.focusSessionParticipant.update({
        where: { id: currentParticipant.id },
        data: {
          leftAt: new Date(),
        },
      });
      leftPreviousSession = true;

      // Revalidate paths for the previous session's pod
      if (currentParticipant.session.podId) {
        revalidatePath(`/portal/pods/${currentParticipant.session.podId}`);
      }
    }

    const session = await prisma.focusSession.findUnique({
      where: { id: validated.sessionId },
      include: {
        pod: true,
        participants: true,
      },
    });

    if (!session) {
      return { success: false, error: "Session not found" };
    }

    if (!session.isShared) {
      return { success: false, error: "This is not a shared session" };
    }

    if (session.completed) {
      return { success: false, error: "This session has already ended" };
    }

    if (!session.podId) {
      return { success: false, error: "Session is not associated with a pod" };
    }

    // Check if user is already a participant in this session
    const existingParticipant = session.participants.find(
      (p) => p.userId === user.id && !p.leftAt
    );
    if (existingParticipant) {
      // Calculate remaining time
      const remainingSeconds = getSessionRemainingTime(session);
      return {
        success: true,
        data: {
          id: validated.sessionId,
          remainingSeconds,
          leftPreviousSession,
          previousSessionId,
        },
      };
    }

    // Calculate remaining time before joining
    const remainingSeconds = getSessionRemainingTime(session);

    // Don't allow joining if less than 1 minute remaining
    if (remainingSeconds < 60) {
      return {
        success: false,
        error: "Session is ending soon. Cannot join.",
      };
    }

    // Add user as participant
    await prisma.focusSessionParticipant.create({
      data: {
        sessionId: validated.sessionId,
        userId: user.id,
        joinedAt: new Date(),
      },
    });

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    revalidatePath(`/portal/pods/${session.podId}`);
    revalidatePath("/portal/discover");

    return {
      success: true,
      data: {
        id: validated.sessionId,
        remainingSeconds,
        leftPreviousSession,
        previousSessionId,
      },
    };
  } catch (error) {
    console.error("Error joining shared session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to join shared session" };
  }
}

/**
 * Leaves a shared focus session (without ending it)
 */
export async function leaveSharedSession(
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = joinSessionSchema.parse(data); // Reuse joinSessionSchema for sessionId

    const session = await prisma.focusSession.findUnique({
      where: { id: validated.sessionId },
      include: {
        participants: true,
      },
    });

    if (!session) {
      return { success: false, error: "Session not found" };
    }

    if (!session.isShared) {
      return { success: false, error: "This is not a shared session" };
    }

    // Find active participant
    const participant = session.participants.find(
      (p) => p.userId === user.id && !p.leftAt
    );

    if (!participant) {
      return {
        success: false,
        error: "You are not a participant in this session",
      };
    }

    // Mark participant as left
    await prisma.focusSessionParticipant.update({
      where: { id: participant.id },
      data: {
        leftAt: new Date(),
      },
    });

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (session.podId) {
      revalidatePath(`/portal/pods/${session.podId}`);
    }

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error leaving shared session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to leave shared session" };
  }
}

/**
 * Gets the active focus session for a pod
 */
export async function getActivePodSession(podId: string) {
  const pod = await prisma.pod.findUnique({
    where: { id: podId },
    include: {
      activeFocusSession: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
          participants: {
            where: {
              leftAt: null,
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
            },
            orderBy: {
              joinedAt: "asc",
            },
          },
        },
      },
    },
  });

  if (!pod?.activeFocusSession || pod.activeFocusSession.completed) {
    return null;
  }

  const session = pod.activeFocusSession;
  const remainingSeconds = getSessionRemainingTime(session);

  return {
    id: session.id,
    duration: session.duration,
    startedAt: session.startedAt,
    sessionStartedAt: session.sessionStartedAt,
    remainingSeconds,
    focusMusicUrl: session.focusMusicUrl,
    creator: {
      id: session.user.id,
      name: session.user.name,
      image: session.user.image,
    },
    participants: session.participants.map((p) => ({
      id: p.user.id,
      name: p.user.name,
      image: p.user.image,
      joinedAt: p.joinedAt,
    })),
  };
}

/**
 * Calculates remaining time for a session based on server timestamp
 */
function getSessionRemainingTime(session: {
  duration: number;
  sessionStartedAt: Date;
}): number {
  const now = new Date();
  const elapsedSeconds = Math.floor(
    (now.getTime() - session.sessionStartedAt.getTime()) / 1000
  );
  const totalSeconds = session.duration * 60;
  const remaining = Math.max(0, totalSeconds - elapsedSeconds);
  return remaining;
}

/**
 * Gets remaining time for a session (public function)
 */
export async function getSessionRemainingTimeAction(sessionId: string) {
  const session = await prisma.focusSession.findUnique({
    where: { id: sessionId },
    select: {
      duration: true,
      sessionStartedAt: true,
      completed: true,
    },
  });

  if (!session || session.completed) {
    return null;
  }

  return getSessionRemainingTime(session);
}

/**
 * Submits session outcome and posts to pod chat
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex outcome submission logic required
export async function submitSessionOutcome(
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = submitOutcomeSchema.parse(data);

    const session = await prisma.focusSession.findUnique({
      where: { id: validated.sessionId },
      include: {
        pod: true,
        participants: {
          where: {
            userId: user.id,
          },
        },
      },
    });

    if (!session) {
      return { success: false, error: "Session not found" };
    }

    // Check if user is the creator or a participant
    if (session.isShared) {
      const participant = session.participants.find(
        (p) => p.userId === user.id
      );
      if (!participant) {
        return {
          success: false,
          error: "You are not a participant in this session",
        };
      }

      // Update participant outcome
      await prisma.focusSessionParticipant.updateMany({
        where: {
          sessionId: validated.sessionId,
          userId: user.id,
        },
        data: {
          outcome: validated.outcome,
        },
      });
    } else {
      if (session.userId !== user.id) {
        return { success: false, error: "Unauthorized" };
      }

      // Update session outcome
      await prisma.focusSession.update({
        where: { id: validated.sessionId },
        data: {
          outcome: validated.outcome,
        },
      });
    }

    // Post outcome to pod chat if session has a pod (shared or solo with pod)
    if (session.podId && session.pod?.streamChannelId) {
      try {
        const userName = user.name || "Someone";
        await streamChatProvider.sendSessionOutcome(
          session.pod.streamChannelId,
          user.id,
          userName,
          validated.outcome
        );
      } catch (streamError) {
        console.error("Error posting outcome to chat:", streamError);
        // Continue even if Stream Chat fails
      }
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (session.podId) {
      revalidatePath(`/portal/pods/${session.podId}`);
    }

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error submitting session outcome:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to submit session outcome" };
  }
}

/**
 * Gets all active shared focus sessions across all pods
 */
export async function getAllActiveSessions() {
  const _now = new Date();

  const sessions = await prisma.focusSession.findMany({
    where: {
      isShared: true,
      completed: false,
      podId: { not: null },
    },
    include: {
      pod: {
        select: {
          id: true,
          name: true,
          focusMusicUrl: true,
          members: {
            select: {
              userId: true,
            },
          },
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      participants: {
        where: {
          leftAt: null,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
      },
    },
    orderBy: {
      sessionStartedAt: "desc",
    },
  });

  // Filter out sessions that have actually ended (based on server time)
  const activeSessions = sessions
    .map((session) => {
      const remainingSeconds = getSessionRemainingTime(session);
      if (remainingSeconds <= 0) {
        return null;
      }
      return {
        id: session.id,
        duration: session.duration,
        startedAt: session.startedAt,
        sessionStartedAt: session.sessionStartedAt,
        remainingSeconds,
        pod: {
          id: session.pod?.id,
          name: session.pod?.name,
          focusMusicUrl: session.pod?.focusMusicUrl,
          memberCount: session.pod?.members.length,
        },
        creator: {
          id: session.user.id,
          name: session.user.name,
          image: session.user.image,
        },
        participants: session.participants.map((p) => ({
          id: p.user.id,
          name: p.user.name,
          image: p.user.image,
          joinedAt: p.joinedAt,
        })),
        participantCount: session.participants.length,
      };
    })
    .filter(
      (session): session is NonNullable<typeof session> => session !== null
    );

  return activeSessions;
}

/**
 * Gets active session participants for a pod (for showing badges in chat)
 */
export async function getActiveSessionParticipants(
  podId: string
): Promise<string[]> {
  const pod = await prisma.pod.findUnique({
    where: { id: podId },
    include: {
      activeFocusSession: {
        include: {
          participants: {
            where: {
              leftAt: null,
            },
            select: {
              userId: true,
            },
          },
        },
      },
    },
  });

  if (!pod?.activeFocusSession || pod.activeFocusSession.completed) {
    return [];
  }

  return pod.activeFocusSession.participants.map((p) => p.userId);
}

/**
 * Gets the user's current active focus session (if any)
 */
export async function getUserActiveSession(userId: string) {
  const _now = new Date();

  // Find active sessions where user is a participant
  const participantSession = await prisma.focusSessionParticipant.findFirst({
    where: {
      userId,
      leftAt: null,
      session: {
        isShared: true,
        completed: false,
      },
    },
    include: {
      session: {
        include: {
          pod: {
            select: {
              id: true,
              name: true,
              focusMusicUrl: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
          participants: {
            where: {
              leftAt: null,
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      joinedAt: "desc",
    },
  });

  if (!participantSession) {
    return null;
  }

  const session = participantSession.session;
  const remainingSeconds = getSessionRemainingTime(session);

  // If session has ended, return null
  if (remainingSeconds <= 0) {
    return null;
  }

  return {
    id: session.id,
    duration: session.duration,
    startedAt: session.startedAt,
    sessionStartedAt: session.sessionStartedAt,
    remainingSeconds,
    pod: session.pod
      ? {
          id: session.pod.id,
          name: session.pod.name,
          focusMusicUrl: session.pod.focusMusicUrl,
        }
      : null,
    creator: {
      id: session.user.id,
      name: session.user.name,
      image: session.user.image,
    },
    participants: session.participants.map((p) => ({
      id: p.user.id,
      name: p.user.name,
      image: p.user.image,
      joinedAt: p.joinedAt,
    })),
  };
}

/**
 * Gets session history for a POD or globally
 */
export async function getSessionHistory(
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

/**
 * Gets detailed analytics for a specific session
 */
export async function getSessionAnalytics(sessionId: string) {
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
            },
          },
        },
      },
      pod: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  const totalParticipants = session.participants.length;
  const activeParticipants = session.participants.filter(
    (p) => p.isActive
  ).length;
  const averageParticipationDuration =
    session.averageParticipationDuration ?? 0;

  // Calculate participation percentages
  const participantData = session.participants.map((p) => {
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
      joinedAt: p.joinedAt,
      leftAt: p.leftAt,
      isActive: p.isActive,
      phasesCompleted: p.phasesCompleted,
      participationPercentage: Math.round(participationPercentage),
      outcome: p.outcome,
    };
  });

  return {
    id: session.id,
    duration: session.duration,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    completed: session.completed,
    pod: session.pod,
    totalParticipants,
    activeParticipants,
    averageParticipationDuration: Math.round(averageParticipationDuration),
    participantData,
  };
}

/**
 * Share content templates for focus sessions
 */
export type ShareTemplate = {
  text: string;
  url?: string;
};

/**
 * Generates shareable content for session start
 */
// biome-ignore lint/suspicious/useAwait: Server Actions must be async functions in Next.js
export async function generateSessionStartShareContent(
  podName: string,
  duration: number
): Promise<ShareTemplate> {
  const text = `Just started a ${duration}-minute focus session with ${podName} 🎯\n\nTime to get things done!`;
  return { text };
}

/**
 * Generates shareable content for session completion
 */
// biome-ignore lint/suspicious/useAwait: Server Actions must be async functions in Next.js
export async function generateSessionCompleteShareContent(
  podName: string,
  duration: number,
  outcome?: string
): Promise<ShareTemplate> {
  let text = `Just completed a ${duration}-minute focus session! 🚀`;

  if (podName) {
    text += `\n\nWorked with ${podName}`;
  }

  if (outcome) {
    text += `\n\n${outcome}`;
  }

  return { text };
}

/**
 * Records that a focus session was shared
 */
export async function shareFocusSession(
  sessionId: string,
  platform: "twitter" | "linkedin" | "copy"
): Promise<ActionResult<{ shared: boolean }>> {
  try {
    const user = await requireAuth();

    // Verify session exists and user has access
    const session = await prisma.focusSession.findUnique({
      where: { id: sessionId },
      include: {
        participants: {
          where: { userId: user.id },
        },
      },
    });

    if (!session) {
      return { success: false, error: "Session not found" };
    }

    // Check if user is the creator or a participant
    const isCreator = session.userId === user.id;
    const isParticipant = session.participants.length > 0;

    if (!(isCreator || isParticipant)) {
      return {
        success: false,
        error: "You don't have permission to share this session",
      };
    }

    // Update session with share information
    await prisma.focusSession.update({
      where: { id: sessionId },
      data: {
        sharedAt: new Date(),
        sharePlatform: platform,
      },
    });

    revalidatePath(`/portal/pods/${session.podId}`);
    revalidatePath("/portal");

    return { success: true, data: { shared: true } };
  } catch (error) {
    console.error("Error sharing session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to share session" };
  }
}

/**
 * Gets share URL for a focus session
 */
export async function getSessionShareUrl(
  sessionId: string,
  baseUrl?: string
): Promise<string> {
  let url = baseUrl;

  if (!url) {
    // Try to get from headers (server-side)
    try {
      const headersList = await headers();
      const host = headersList.get("host");
      const protocol = headersList.get("x-forwarded-proto") || "https";
      if (host) {
        url = `${protocol}://${host}`;
      }
    } catch {
      // Headers not available, fallback to empty string
      url = "";
    }
  }

  return `${url}/portal/sessions/${sessionId}`;
}
