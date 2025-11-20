/**
 * Flow Engine - Handles automatic phase progression
 * This should be called periodically (via cron) to check and progress phases
 */

import { updatePodStreak } from "@/actions/koowerk/checkins";
import { prisma } from "@/lib/prisma";

/**
 * Calculates remaining time for a phase in seconds
 */
export function calculatePhaseRemainingTime(
  startedAt: Date,
  durationMinutes: number
): number {
  const now = new Date();
  const elapsedSeconds = Math.floor(
    (now.getTime() - startedAt.getTime()) / 1000
  );
  const totalSeconds = durationMinutes * 60;
  const remaining = Math.max(0, totalSeconds - elapsedSeconds);
  return remaining;
}

/**
 * Checks and progresses phases for all active flow instances
 * This should be called periodically (every minute or so)
 */
export async function progressActiveFlowInstances() {
  const _now = new Date();

  // Get all active flow instances
  const activeInstances = await prisma.focusFlowInstance.findMany({
    where: {
      completed: false,
    },
    include: {
      flow: {
        include: {
          phases: {
            orderBy: {
              order: "asc",
            },
          },
        },
      },
      pod: true,
      phaseProgress: {
        where: {
          endedAt: null,
        },
        include: {
          phase: true,
        },
        orderBy: {
          startedAt: "desc",
        },
        take: 1,
      },
    },
  });

  const results: Array<{
    instanceId: string;
    success: boolean;
    flowCompleted: boolean;
  }> = [];

  for (const instance of activeInstances) {
    const currentPhaseProgress = instance.phaseProgress[0];

    if (!currentPhaseProgress) {
      // No active phase - this shouldn't happen, but skip
      continue;
    }

    const remainingSeconds = calculatePhaseRemainingTime(
      currentPhaseProgress.startedAt,
      currentPhaseProgress.phase.duration
    );

    // If phase time is up, progress to next phase
    if (remainingSeconds <= 0) {
      const result = await progressInstanceToNextPhase(instance.id);
      results.push({
        instanceId: instance.id,
        success: result.success,
        flowCompleted: result.flowCompleted,
      });
    }
  }

  return results;
}

/**
 * Progresses a specific flow instance to the next phase
 */
export async function progressInstanceToNextPhase(instanceId: string): Promise<{
  success: boolean;
  flowCompleted: boolean;
  error?: string;
}> {
  try {
    const instance = await prisma.focusFlowInstance.findUnique({
      where: { id: instanceId },
      include: {
        flow: {
          include: {
            phases: {
              orderBy: {
                order: "asc",
              },
            },
          },
        },
        pod: true,
        phaseProgress: {
          where: {
            endedAt: null,
          },
        },
      },
    });

    if (!instance) {
      return {
        success: false,
        flowCompleted: false,
        error: "Instance not found",
      };
    }

    if (instance.completed) {
      return {
        success: false,
        flowCompleted: true,
        error: "Instance already completed",
      };
    }

    const now = new Date();
    const currentPhaseIndex = instance.currentPhaseIndex;
    const phases = instance.flow.phases;

    // Mark current phase as completed
    if (instance.phaseProgress.length > 0) {
      await prisma.focusFlowPhaseProgress.updateMany({
        where: {
          instanceId,
          endedAt: null,
        },
        data: {
          endedAt: now,
          completed: true,
        },
      });
    }

    // Check if there's a next phase
    const nextPhaseIndex = currentPhaseIndex + 1;
    if (nextPhaseIndex >= phases.length) {
      // Flow is complete
      await prisma.focusFlowInstance.update({
        where: { id: instanceId },
        data: {
          completed: true,
          endedAt: now,
        },
      });

      // Clear pod's active flow instance
      if (instance.podId) {
        await prisma.pod.update({
          where: { id: instance.podId },
          data: { activeFlowInstanceId: null },
        });

        // Update pod streak and ritual stats
        await updatePodStreak(instance.podId);
        await updatePodRitualStats(instance.podId);
      }

      return { success: true, flowCompleted: true };
    }

    // Start next phase
    const nextPhase = phases[nextPhaseIndex];
    await prisma.$transaction([
      prisma.focusFlowInstance.update({
        where: { id: instanceId },
        data: {
          currentPhaseIndex: nextPhaseIndex,
        },
      }),
      prisma.focusFlowPhaseProgress.create({
        data: {
          instanceId,
          phaseId: nextPhase.id,
          startedAt: now,
          completed: false,
        },
      }),
    ]);

    return { success: true, flowCompleted: false };
  } catch (error) {
    console.error("Error progressing flow instance:", error);
    return {
      success: false,
      flowCompleted: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Updates pod ritual statistics after a flow completes
 */
async function updatePodRitualStats(podId: string) {
  const pod = await prisma.pod.findUnique({
    where: { id: podId },
    include: {
      focusFlows: {
        include: {
          instances: {
            where: {
              completed: true,
            },
          },
        },
      },
    },
  });

  if (!pod) {
    return;
  }

  // Count completed rituals
  const completedRituals = pod.focusFlows.reduce(
    (sum, flow) => sum + flow.instances.length,
    0
  );

  // Find most used flow (favorite pattern)
  const flowUsage = new Map<string, number>();
  for (const flow of pod.focusFlows) {
    flowUsage.set(flow.id, flow.instances.length);
  }

  const favoriteFlowId = Array.from(flowUsage.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0];

  const favoriteFlow = favoriteFlowId
    ? pod.focusFlows.find((f) => f.id === favoriteFlowId)
    : null;

  // Calculate average attendance (simplified - count participants in completed instances)
  const allInstances = pod.focusFlows.flatMap((f) => f.instances);
  const totalParticipants = allInstances.reduce((sum, _instance) => {
    // This would need to query participants, simplified for now
    return sum + 1; // Placeholder
  }, 0);

  const averageAttendance =
    allInstances.length > 0 ? totalParticipants / allInstances.length : 0;

  // Update pod stats
  await prisma.pod.update({
    where: { id: podId },
    data: {
      ritualCompletionCount: completedRituals,
      favoriteRitualPattern: favoriteFlow?.name || null,
      averageAttendance,
      lastRitualDate: new Date(),
    },
  });
}
