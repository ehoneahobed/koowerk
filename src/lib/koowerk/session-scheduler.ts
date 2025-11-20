"use server";

import { prisma } from "@/lib/prisma";

type OverlapCheckResult = {
  hasOverlap: boolean;
  conflictingSessions?: Array<{
    id: string;
    type: "active" | "scheduled" | "flow";
    startAt: Date;
    endAt: Date;
    name?: string;
  }>;
  suggestedTimes?: Date[];
  errorMessage?: string;
};

type ValidateNoOverlapsOptions = {
  podId: string;
  startAt: Date;
  duration: number;
  excludeScheduledSessionId?: string;
  bufferMinutes?: number;
};

type RecurrencePattern = {
  type: "daily" | "weekly" | "monthly";
  daysOfWeek?: number[];
  interval?: number;
  endDate?: string;
};

type ScheduledSessionWithFlow = {
  id: string;
  duration: number;
  scheduledStartAt: Date;
  flowId: string | null;
  flow: {
    name: string;
    phases: Array<{ duration: number }>;
  } | null;
  recurrencePattern: RecurrencePattern | null;
};

/**
 * Calculates the total duration for a scheduled session (handles flow-based sessions)
 */
function calculateScheduledDuration(
  scheduled: ScheduledSessionWithFlow
): number {
  if (scheduled.flowId && scheduled.flow) {
    return scheduled.flow.phases.reduce(
      (sum, phase) => sum + phase.duration,
      scheduled.duration
    );
  }
  return scheduled.duration;
}

/**
 * Calculates the increment days for a recurrence pattern
 */
function getRecurrenceIncrementDays(pattern: RecurrencePattern): number {
  const interval = pattern.interval ?? 1;
  if (pattern.type === "daily") {
    return interval;
  }
  if (pattern.type === "weekly") {
    return interval * 7;
  }
  return interval * 30;
}

type RecurringPatternCheckOptions = {
  scheduled: ScheduledSessionWithFlow;
  pattern: RecurrencePattern;
  scheduledDuration: number;
  scheduledEndAt: Date;
  range: TimeRange;
  conflicts: NonNullable<OverlapCheckResult["conflictingSessions"]>;
};

/**
 * Checks if a date should be skipped for recurring pattern
 */
function shouldSkipRecurringDate(
  checkDate: Date,
  pattern: RecurrencePattern,
  now: Date
): boolean {
  if (pattern.endDate && checkDate > new Date(pattern.endDate)) {
    return true;
  }
  if (checkDate < now) {
    return true;
  }
  if (pattern.type === "weekly" && pattern.daysOfWeek) {
    const dayOfWeek = checkDate.getDay();
    if (!pattern.daysOfWeek.includes(dayOfWeek)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks for conflicts with recurring pattern occurrences
 */
function checkRecurringPatternConflicts(
  options: RecurringPatternCheckOptions
): void {
  const {
    scheduled,
    pattern,
    scheduledDuration,
    scheduledEndAt,
    range,
    conflicts,
  } = options;

  const now = new Date();
  const checkUntil = new Date(
    Math.max(range.end.getTime(), scheduledEndAt.getTime()) +
      30 * 24 * 60 * 60 * 1000
  ); // Check 30 days ahead

  let checkDate = new Date(scheduled.scheduledStartAt);
  const incrementDays = getRecurrenceIncrementDays(pattern);

  while (checkDate <= checkUntil) {
    if (shouldSkipRecurringDate(checkDate, pattern, now)) {
      // Skip past occurrences and beyond end date
      const skipDays =
        pattern.type === "weekly" && pattern.daysOfWeek ? 7 : incrementDays;
      checkDate = new Date(
        checkDate.getTime() + skipDays * 24 * 60 * 60 * 1000
      );
      continue;
    }

    const recurringEndAt = new Date(
      checkDate.getTime() + scheduledDuration * 60 * 1000
    );

    const recurringRange: TimeRange = {
      start: checkDate,
      end: recurringEndAt,
      adjustedStart: checkDate,
      adjustedEnd: recurringEndAt,
    };

    if (checkTimeOverlap(range, recurringRange)) {
      conflicts.push({
        id: scheduled.id,
        type: "scheduled",
        startAt: checkDate,
        endAt: recurringEndAt,
        name: scheduled.flow
          ? `Recurring Flow: ${scheduled.flow.name}`
          : `Recurring Session (${scheduledDuration} min)`,
      });
      break; // Found a conflict, no need to check further
    }

    // Move to next occurrence
    checkDate = new Date(
      checkDate.getTime() + incrementDays * 24 * 60 * 60 * 1000
    );
  }
}

/**
 * Checks for conflicts with active focus session
 */
function checkActiveFocusSession(
  pod: {
    activeFocusSession: {
      id: string;
      sessionStartedAt: Date;
      duration: number;
      completed: boolean;
    } | null;
  },
  range: TimeRange,
  conflicts: NonNullable<OverlapCheckResult["conflictingSessions"]>
): void {
  if (!pod?.activeFocusSession || pod.activeFocusSession.completed) {
    return;
  }

  const session = pod.activeFocusSession;
  const sessionEndAt = new Date(
    session.sessionStartedAt.getTime() + session.duration * 60 * 1000
  );

  const sessionRange: TimeRange = {
    start: session.sessionStartedAt,
    end: sessionEndAt,
    adjustedStart: session.sessionStartedAt,
    adjustedEnd: sessionEndAt,
  };

  if (checkTimeOverlap(range, sessionRange)) {
    conflicts.push({
      id: session.id,
      type: "active",
      startAt: session.sessionStartedAt,
      endAt: sessionEndAt,
      name: `Focus Session (${session.duration} min)`,
    });
  }
}

/**
 * Checks for conflicts with active flow instance
 */
function checkActiveFlowInstance(
  pod: {
    activeFlowInstance: {
      id: string;
      startedAt: Date;
      completed: boolean;
      flow: { name: string; phases: Array<{ duration: number }> };
    } | null;
  },
  range: TimeRange,
  conflicts: NonNullable<OverlapCheckResult["conflictingSessions"]>
): void {
  if (!pod?.activeFlowInstance || pod.activeFlowInstance.completed) {
    return;
  }

  const instance = pod.activeFlowInstance;
  const flowDuration = instance.flow.phases.reduce(
    (sum, phase) => sum + phase.duration,
    0
  );
  const instanceEndAt = new Date(
    instance.startedAt.getTime() + flowDuration * 60 * 1000
  );

  const instanceRange: TimeRange = {
    start: instance.startedAt,
    end: instanceEndAt,
    adjustedStart: instance.startedAt,
    adjustedEnd: instanceEndAt,
  };

  if (checkTimeOverlap(range, instanceRange)) {
    conflicts.push({
      id: instance.id,
      type: "flow",
      startAt: instance.startedAt,
      endAt: instanceEndAt,
      name: `Flow: ${instance.flow.name}`,
    });
  }
}

type TimeRange = {
  start: Date;
  end: Date;
  adjustedStart: Date;
  adjustedEnd: Date;
};

/**
 * Checks if two time ranges overlap
 */
function checkTimeOverlap(range1: TimeRange, range2: TimeRange): boolean {
  return (
    (range1.start < range2.end && range1.end > range2.start) ||
    (range1.adjustedStart < range2.adjustedEnd &&
      range1.adjustedEnd > range2.adjustedStart)
  );
}

/**
 * Checks conflicts with scheduled sessions
 */
async function checkScheduledSessionConflicts(
  podId: string,
  range: TimeRange,
  excludeScheduledSessionId: string | undefined,
  conflicts: NonNullable<OverlapCheckResult["conflictingSessions"]>
): Promise<void> {
  const scheduledSessions = await prisma.scheduledSession.findMany({
    where: {
      podId,
      isActive: true,
      scheduledStartAt: {
        gte: new Date(), // Only check future schedules
      },
      id: excludeScheduledSessionId
        ? { not: excludeScheduledSessionId }
        : undefined,
    },
    include: {
      flow: {
        select: {
          name: true,
          phases: {
            select: {
              duration: true,
            },
            orderBy: { order: "asc" },
          },
        },
      },
    },
  });

  for (const scheduled of scheduledSessions) {
    const scheduledWithFlow: ScheduledSessionWithFlow = {
      ...scheduled,
      recurrencePattern: scheduled.recurrencePattern
        ? (scheduled.recurrencePattern as RecurrencePattern)
        : null,
    };
    const scheduledDuration = calculateScheduledDuration(scheduledWithFlow);
    const scheduledEndAt = new Date(
      scheduled.scheduledStartAt.getTime() + scheduledDuration * 60 * 1000
    );

    const scheduledRange: TimeRange = {
      start: scheduled.scheduledStartAt,
      end: scheduledEndAt,
      adjustedStart: scheduled.scheduledStartAt,
      adjustedEnd: scheduledEndAt,
    };

    // Check for overlap
    if (checkTimeOverlap(range, scheduledRange)) {
      conflicts.push({
        id: scheduled.id,
        type: "scheduled",
        startAt: scheduled.scheduledStartAt,
        endAt: scheduledEndAt,
        name: scheduled.flow
          ? `Scheduled Flow: ${scheduled.flow.name}`
          : `Scheduled Session (${scheduledDuration} min)`,
      });
    }

    // Also check for recurring pattern conflicts
    if (scheduledWithFlow.recurrencePattern) {
      const pattern = scheduledWithFlow.recurrencePattern;
      checkRecurringPatternConflicts({
        scheduled: scheduledWithFlow,
        pattern,
        scheduledDuration,
        scheduledEndAt,
        range,
        conflicts,
      });
    }
  }
}

/**
 * Generates suggested times after conflicts
 */
function generateSuggestedTimes(
  conflicts: NonNullable<OverlapCheckResult["conflictingSessions"]>,
  bufferMs: number
): Date[] {
  const suggestedTimes: Date[] = [];
  for (const conflict of conflicts) {
    const suggested = new Date(conflict.endAt.getTime() + bufferMs);
    if (suggested > new Date()) {
      suggestedTimes.push(suggested);
    }
  }
  return suggestedTimes.slice(0, 3); // Return top 3 suggestions
}

/**
 * Validates that a new session doesn't overlap with existing active or scheduled sessions
 * @param options - Validation options
 * @returns Overlap check result with conflicts and suggestions
 */
export async function validateNoOverlaps(
  options: ValidateNoOverlapsOptions
): Promise<OverlapCheckResult> {
  const {
    podId,
    startAt,
    duration,
    excludeScheduledSessionId,
    bufferMinutes = 5,
  } = options;
  const endAt = new Date(startAt.getTime() + duration * 60 * 1000);
  const bufferMs = bufferMinutes * 60 * 1000;

  // Adjust start/end times with buffer
  const adjustedStartAt = new Date(startAt.getTime() - bufferMs);
  const adjustedEndAt = new Date(endAt.getTime() + bufferMs);

  const conflicts: OverlapCheckResult["conflictingSessions"] = [];

  const range: TimeRange = {
    start: startAt,
    end: endAt,
    adjustedStart: adjustedStartAt,
    adjustedEnd: adjustedEndAt,
  };

  // Check for active focus sessions
  const pod = await prisma.pod.findUnique({
    where: { id: podId },
    include: {
      activeFocusSession: true,
      activeFlowInstance: {
        include: {
          flow: {
            include: {
              phases: {
                orderBy: { order: "asc" },
              },
            },
          },
        },
      },
    },
  });

  if (pod) {
    checkActiveFocusSession(pod, range, conflicts);
    checkActiveFlowInstance(pod, range, conflicts);
  }

  // Check for scheduled sessions
  await checkScheduledSessionConflicts(
    podId,
    range,
    excludeScheduledSessionId,
    conflicts
  );

  if (conflicts.length > 0) {
    const suggestedTimes = generateSuggestedTimes(conflicts, bufferMs);

    return {
      hasOverlap: true,
      conflictingSessions: conflicts,
      suggestedTimes,
      errorMessage: `This session overlaps with ${conflicts.length} existing ${conflicts.length === 1 ? "session" : "sessions"}. Please choose a different time.`,
    };
  }

  return {
    hasOverlap: false,
  };
}

/**
 * Calculates the total duration for a scheduled session
 * (handles both regular sessions and flow-based sessions)
 */
export async function getScheduledSessionDuration(
  flowId: string | null | undefined,
  defaultDuration: number
): Promise<number> {
  if (!flowId) {
    return defaultDuration;
  }

  const flow = await prisma.focusFlow.findUnique({
    where: { id: flowId },
    include: {
      phases: {
        orderBy: { order: "asc" },
      },
    },
  });

  if (!flow) {
    return defaultDuration;
  }

  return flow.phases.reduce((sum, phase) => sum + phase.duration, 0);
}
