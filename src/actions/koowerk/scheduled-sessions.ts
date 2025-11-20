"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma";
import {
  getScheduledSessionDuration,
  validateNoOverlaps,
} from "@/lib/koowerk/session-scheduler";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import {
  createScheduledSessionSchema,
  updateScheduledSessionSchema,
} from "@/lib/validations/koowerk.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Creates a new scheduled session with overlap validation
 */
export async function createScheduledSession(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = createScheduledSessionSchema.parse(data);

    // Check if user is a member of the pod
    const podMember = await prisma.podMember.findUnique({
      where: {
        userId_podId: {
          userId: user.id,
          podId: validated.podId,
        },
      },
    });

    if (!podMember) {
      return { success: false, error: "You are not a member of this pod" };
    }

    // Calculate actual duration (if flow-based, use flow duration)
    const actualDuration = await getScheduledSessionDuration(
      validated.flowId,
      validated.duration
    );

    // Validate no overlaps
    const overlapCheck = await validateNoOverlaps({
      podId: validated.podId,
      startAt: validated.scheduledStartAt,
      duration: actualDuration,
    });

    if (overlapCheck.hasOverlap) {
      return {
        success: false,
        error:
          overlapCheck.errorMessage ??
          "This session overlaps with an existing session",
      };
    }

    // Create scheduled session
    const scheduledSession = await prisma.scheduledSession.create({
      data: {
        podId: validated.podId,
        flowId: validated.flowId || null,
        scheduledStartAt: validated.scheduledStartAt,
        duration: validated.duration,
        recurrencePattern: validated.recurrencePattern ?? Prisma.JsonNull,
        createdById: user.id,
        isActive: true,
      },
      select: { id: true },
    });

    revalidatePath(`/portal/pods/${validated.podId}`);
    revalidatePath("/portal/sessions");

    return { success: true, data: scheduledSession };
  } catch (error) {
    console.error("Error creating scheduled session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create scheduled session" };
  }
}

/**
 * Gets all scheduled sessions for a pod
 */
export async function getPodScheduledSessions(podId: string) {
  const now = new Date();

  // Fetch all active scheduled sessions (Prisma doesn't support { not: null } on JSON fields)
  const allSessions = await prisma.scheduledSession.findMany({
    where: {
      podId,
      isActive: true,
    },
    include: {
      flow: {
        include: {
          phases: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              type: true,
              name: true,
              duration: true,
              order: true,
            },
          },
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
    orderBy: {
      scheduledStartAt: "asc",
    },
  });

  // Filter to include future one-time sessions OR any recurring sessions
  const scheduledSessions = allSessions.filter(
    (session) =>
      session.scheduledStartAt >= now || session.recurrencePattern !== null
  );

  return scheduledSessions.map((session) => {
    const actualDuration = session.flow
      ? session.flow.phases.reduce((sum, phase) => sum + phase.duration, 0)
      : session.duration;

    return {
      id: session.id,
      podId: session.podId,
      flowId: session.flowId,
      flow: session.flow,
      scheduledStartAt: session.scheduledStartAt,
      duration: actualDuration,
      recurrencePattern: session.recurrencePattern,
      createdById: session.createdById,
      creator: session.creator,
      isActive: session.isActive,
      lastTriggeredAt: session.lastTriggeredAt,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    };
  });
}

/**
 * Gets the next scheduled session for a pod
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex date calculation logic required
export async function getNextScheduledSession(podId: string) {
  const now = new Date();

  // Find the next one-time scheduled session
  // Note: Prisma doesn't support filtering JSON fields by null, so we filter in code
  const futureSessions = await prisma.scheduledSession.findMany({
    where: {
      podId,
      isActive: true,
      scheduledStartAt: { gte: now },
    },
    include: {
      flow: {
        include: {
          phases: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              type: true,
              name: true,
              duration: true,
              order: true,
            },
          },
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
    orderBy: {
      scheduledStartAt: "asc",
    },
  });

  // Filter to only one-time sessions (recurrencePattern is null)
  const nextOneTime =
    futureSessions.find((session) => session.recurrencePattern === null) ||
    null;

  // Find active recurring sessions
  // Note: Prisma doesn't support { not: null } on JSON fields, so we filter in code
  const allActiveSessions = await prisma.scheduledSession.findMany({
    where: {
      podId,
      isActive: true,
    },
    include: {
      flow: {
        include: {
          phases: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              type: true,
              name: true,
              duration: true,
              order: true,
            },
          },
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
  });

  // Filter to only recurring sessions (those with recurrencePattern not null)
  const recurringSessions = allActiveSessions.filter(
    (session) => session.recurrencePattern !== null
  );

  // Calculate next occurrence for recurring sessions
  let nextRecurring: typeof nextOneTime | null = null;
  let nextRecurringTime: Date | null = null;

  for (const recurring of recurringSessions) {
    const pattern = recurring.recurrencePattern as {
      type: "daily" | "weekly" | "monthly";
      daysOfWeek?: number[];
      interval?: number;
      endDate?: string;
    };

    // Calculate next occurrence based on pattern
    let nextOccurrence = new Date(recurring.scheduledStartAt);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    while (nextOccurrence <= today) {
      if (pattern.type === "daily") {
        nextOccurrence = new Date(
          nextOccurrence.getTime() +
            (pattern.interval ?? 1) * 24 * 60 * 60 * 1000
        );
      } else if (pattern.type === "weekly") {
        nextOccurrence = new Date(
          nextOccurrence.getTime() +
            (pattern.interval ?? 1) * 7 * 24 * 60 * 60 * 1000
        );
      } else if (pattern.type === "monthly") {
        nextOccurrence = new Date(
          nextOccurrence.getTime() +
            (pattern.interval ?? 1) * 30 * 24 * 60 * 60 * 1000
        );
      }
    }

    // Check if within end date
    if (pattern.endDate && nextOccurrence > new Date(pattern.endDate)) {
      continue;
    }

    // For weekly, check days of week
    if (pattern.type === "weekly" && pattern.daysOfWeek) {
      const dayOfWeek = nextOccurrence.getDay();
      if (!pattern.daysOfWeek.includes(dayOfWeek)) {
        // Find next matching day
        let daysToAdd = 1;
        while (daysToAdd < 7) {
          const checkDate = new Date(
            nextOccurrence.getTime() + daysToAdd * 24 * 60 * 60 * 1000
          );
          if (pattern.daysOfWeek.includes(checkDate.getDay())) {
            nextOccurrence = checkDate;
            break;
          }
          daysToAdd += 1;
        }
      }
    }

    if (!nextRecurringTime || nextOccurrence < nextRecurringTime) {
      nextRecurringTime = nextOccurrence;
      nextRecurring = {
        ...recurring,
        scheduledStartAt: nextOccurrence,
      };
    }
  }

  // Compare next one-time vs next recurring
  if (nextOneTime && nextRecurring && nextRecurringTime) {
    return nextOneTime.scheduledStartAt < nextRecurringTime
      ? nextOneTime
      : nextRecurring;
  }

  return nextOneTime || nextRecurring;
}

/**
 * Updates a scheduled session
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex validation and update logic required
export async function updateScheduledSession(
  scheduledSessionId: string,
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = updateScheduledSessionSchema.parse(data);

    // Get existing scheduled session
    const existing = await prisma.scheduledSession.findUnique({
      where: { id: scheduledSessionId },
    });

    if (!existing) {
      return { success: false, error: "Scheduled session not found" };
    }

    // Check if user is the creator or pod owner
    const podMember = await prisma.podMember.findUnique({
      where: {
        userId_podId: {
          userId: user.id,
          podId: existing.podId,
        },
      },
    });

    if (!podMember) {
      return { success: false, error: "You are not a member of this pod" };
    }

    if (existing.createdById !== user.id && podMember.role !== "owner") {
      return {
        success: false,
        error: "Only the creator or pod owner can update scheduled sessions",
      };
    }

    // If updating start time or duration, validate overlaps
    if (validated.scheduledStartAt || validated.duration) {
      const startAt = validated.scheduledStartAt ?? existing.scheduledStartAt;
      const duration = validated.duration ?? existing.duration;
      const actualDuration = await getScheduledSessionDuration(
        existing.flowId,
        duration
      );

      const overlapCheck = await validateNoOverlaps({
        podId: existing.podId,
        startAt,
        duration: actualDuration,
        excludeScheduledSessionId: scheduledSessionId,
      });

      if (overlapCheck.hasOverlap) {
        return {
          success: false,
          error:
            overlapCheck.errorMessage ??
            "This session overlaps with an existing session",
        };
      }
    }

    // Update scheduled session
    await prisma.scheduledSession.update({
      where: { id: scheduledSessionId },
      data: {
        scheduledStartAt: validated.scheduledStartAt,
        duration: validated.duration,
        recurrencePattern:
          validated.recurrencePattern === null
            ? Prisma.JsonNull
            : (validated.recurrencePattern ?? undefined),
        isActive: validated.isActive,
      },
    });

    revalidatePath(`/portal/pods/${existing.podId}`);
    revalidatePath("/portal/sessions");

    return { success: true, data: { id: scheduledSessionId } };
  } catch (error) {
    console.error("Error updating scheduled session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update scheduled session" };
  }
}

/**
 * Deletes a scheduled session
 */
export async function deleteScheduledSession(
  scheduledSessionId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();

    const existing = await prisma.scheduledSession.findUnique({
      where: { id: scheduledSessionId },
      include: {
        pod: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!existing) {
      return { success: false, error: "Scheduled session not found" };
    }

    // Check if user is the creator or pod owner
    const podMember = existing.pod.members.find((m) => m.userId === user.id);
    if (!podMember) {
      return { success: false, error: "You are not a member of this pod" };
    }

    if (existing.createdById !== user.id && podMember.role !== "owner") {
      return {
        success: false,
        error: "Only the creator or pod owner can delete scheduled sessions",
      };
    }

    await prisma.scheduledSession.delete({
      where: { id: scheduledSessionId },
    });

    revalidatePath(`/portal/pods/${existing.podId}`);
    revalidatePath("/portal/sessions");

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting scheduled session:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to delete scheduled session" };
  }
}

/**
 * Checks for session overlaps (public function for UI validation)
 */
export async function checkSessionOverlaps(
  podId: string,
  startAt: Date,
  duration: number,
  excludeScheduledSessionId?: string
) {
  const actualDuration = duration;
  const overlapCheck = await validateNoOverlaps({
    podId,
    startAt,
    duration: actualDuration,
    excludeScheduledSessionId,
  });

  return overlapCheck;
}
