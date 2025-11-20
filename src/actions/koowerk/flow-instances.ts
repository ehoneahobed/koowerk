"use server";

import { revalidatePath } from "next/cache";
import { updatePodStreak } from "@/actions/koowerk/checkins";
import type { Prisma } from "@/generated/prisma";
import { recordUserActivity } from "@/lib/koowerk/activity-tracker";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { streamChatProvider } from "@/lib/stream/stream-chat";
import {
  endFlowInstanceSchema,
  joinFlowInstanceSchema,
  progressToNextPhaseSchema,
  startFlowInstanceSchema,
  submitPhaseOutcomeSchema,
  submitPhaseResponseSchema,
} from "@/lib/validations/koowerk.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Helper function to create a check-in from a flow phase response
 * Allows multiple check-ins per day since they're from different phases
 */
async function createCheckinFromFlowPrompt(options: {
  userId: string;
  podId: string;
  flowInstanceId: string;
  phaseName: string;
  phaseType: string;
  prompt: string | null;
  response: string;
}): Promise<void> {
  const {
    userId,
    podId,
    flowInstanceId,
    phaseName,
    phaseType,
    prompt,
    response,
  } = options;
  try {
    // Format check-in message with phase context
    const phaseEmoji = getPhaseEmoji(phaseType);
    const promptText = prompt ? `\nPrompt: ${prompt}` : "";
    const message = `${phaseEmoji} ${phaseName}${promptText}\n\n${response}`;

    // Create check-in linked to flow instance (flow instance IS the session)
    const checkin = await prisma.checkin.create({
      data: {
        userId,
        podId,
        flowInstanceId,
        message,
        focusSessionId: null, // Explicitly set to null for flow-based check-ins
      },
    });

    console.log("Check-in created successfully:", checkin.id);

    // Post to Stream Chat if channel exists
    const pod = await prisma.pod.findUnique({
      where: { id: podId },
      select: { streamChannelId: true },
    });

    if (pod?.streamChannelId) {
      try {
        await streamChatProvider.sendMessage({
          channelId: pod.streamChannelId,
          userId,
          text: `${phaseEmoji} ${phaseName}: ${response}`,
        });
      } catch (streamError) {
        console.error("Error posting check-in to Stream:", streamError);
        // Continue - check-in is still saved
      }
    }

    // Record activity (but don't update streak since we're allowing multiple per day)
    await recordUserActivity(userId, "checkin");

    // Revalidate paths to ensure check-ins show up immediately
    revalidatePath(`/portal/pods/${podId}`);
    revalidatePath("/portal");
  } catch (error) {
    // Log error with more details but don't fail the phase response submission
    console.error("Error creating check-in from flow prompt:", error);
    if (error instanceof Error) {
      console.error("Error details:", {
        message: error.message,
        stack: error.stack,
        userId,
        podId,
        phaseName,
      });
    }
  }
}

function getPhaseEmoji(phaseType: string): string {
  switch (phaseType) {
    case "ice-breaker":
      return "❄️";
    case "check-in":
      return "✅";
    case "work":
      return "💼";
    case "share":
      return "🎯";
    case "break":
      return "☕";
    default:
      return "📝";
  }
}

/**
 * Starts a focus flow instance
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex flow initialization logic required
export async function startFlowInstance(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = startFlowInstanceSchema.parse(data);

    // Get flow with phases
    const flow = await prisma.focusFlow.findUnique({
      where: { id: validated.flowId },
      include: {
        phases: {
          orderBy: {
            order: "asc",
          },
        },
        pod: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!flow) {
      return { success: false, error: "Flow not found" };
    }

    // Check if user is a member of the pod (if podId is provided)
    if (validated.podId) {
      const podMember = flow.pod?.members.find((m) => m.userId === user.id);
      if (!podMember) {
        return { success: false, error: "You are not a member of this pod" };
      }

      // Check if pod already has an active flow instance
      if (flow.pod.activeFlowInstanceId) {
        const activeInstance = await prisma.focusFlowInstance.findUnique({
          where: { id: flow.pod.activeFlowInstanceId },
        });

        if (activeInstance && !activeInstance.completed) {
          return {
            success: false,
            error: "Pod already has an active flow instance",
          };
        }
      }
    }

    if (flow.phases.length === 0) {
      return { success: false, error: "Flow has no phases" };
    }

    const now = new Date();
    const firstPhase = flow.phases[0];

    // Create flow instance
    const instance = await prisma.focusFlowInstance.create({
      data: {
        flowId: validated.flowId,
        podId: validated.podId || null,
        userId: user.id,
        startedAt: now,
        currentPhaseIndex: 0,
        completed: false,
        participants: {
          create: {
            userId: user.id,
            joinedAt: now,
          },
        },
        phaseProgress: {
          create: {
            phaseId: firstPhase.id,
            startedAt: now,
            completed: false,
          },
        },
      },
    });

    // Update pod with active flow instance
    if (validated.podId) {
      await prisma.pod.update({
        where: { id: validated.podId },
        data: { activeFlowInstanceId: instance.id },
      });

      // Send notification to pod chat
      if (flow.pod?.streamChannelId) {
        try {
          await streamChatProvider.sendSessionNotification(
            flow.pod.streamChannelId,
            user.id,
            user.name || "Someone",
            flow.phases.reduce((sum, p) => sum + p.duration, 0)
          );
        } catch (streamError) {
          console.error("Error sending flow notification:", streamError);
        }
      }
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (validated.podId) {
      revalidatePath(`/portal/pods/${validated.podId}`);
    }

    return { success: true, data: { id: instance.id } };
  } catch (error) {
    console.error("Error starting flow instance:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to start flow instance" };
  }
}

/**
 * Joins an existing flow instance
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex join validation logic required
export async function joinFlowInstance(data: unknown): Promise<
  ActionResult<{
    id: string;
    currentPhaseRemainingSeconds: number;
    leftPreviousInstance?: boolean;
  }>
> {
  try {
    const user = await requireAuth();
    const validated = joinFlowInstanceSchema.parse(data);

    // Check if user is already in an active instance
    const currentParticipant = await prisma.focusFlowParticipant.findFirst({
      where: {
        userId: user.id,
        leftAt: null,
        instance: {
          completed: false,
          id: { not: validated.instanceId },
        },
      },
      include: {
        instance: true,
      },
    });

    let leftPreviousInstance = false;

    // If user is in another instance, leave it first
    if (currentParticipant) {
      await prisma.focusFlowParticipant.update({
        where: { id: currentParticipant.id },
        data: {
          leftAt: new Date(),
        },
      });
      leftPreviousInstance = true;

      if (currentParticipant.instance.podId) {
        revalidatePath(`/portal/pods/${currentParticipant.instance.podId}`);
      }
    }

    const instance = await prisma.focusFlowInstance.findUnique({
      where: { id: validated.instanceId },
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
        participants: true,
        phaseProgress: {
          where: {
            endedAt: null,
          },
          include: {
            phase: true,
          },
        },
      },
    });

    if (!instance) {
      return { success: false, error: "Flow instance not found" };
    }

    if (instance.completed) {
      return { success: false, error: "This flow instance has already ended" };
    }

    // Check if user is already a participant
    const existingParticipant = instance.participants.find(
      (p) => p.userId === user.id && !p.leftAt
    );
    if (existingParticipant) {
      const currentPhase = instance.phaseProgress[0];
      if (currentPhase) {
        const remainingSeconds = getPhaseRemainingTime(
          currentPhase.startedAt,
          currentPhase.phase.duration
        );
        return {
          success: true,
          data: {
            id: validated.instanceId,
            currentPhaseRemainingSeconds: remainingSeconds,
            leftPreviousInstance,
          },
        };
      }
    }

    // Check if user is a member of the pod (if pod instance)
    if (instance.podId) {
      const podMember = await prisma.podMember.findUnique({
        where: {
          userId_podId: {
            userId: user.id,
            podId: instance.podId,
          },
        },
      });

      if (!podMember) {
        return { success: false, error: "You are not a member of this pod" };
      }
    }

    // Calculate remaining time for current phase
    const currentPhase = instance.phaseProgress[0];
    let remainingSeconds = 0;
    if (currentPhase) {
      remainingSeconds = getPhaseRemainingTime(
        currentPhase.startedAt,
        currentPhase.phase.duration
      );
    }

    // Don't allow joining if flow is almost complete
    if (
      remainingSeconds < 60 &&
      instance.currentPhaseIndex >= instance.flow.phases.length - 1
    ) {
      return {
        success: false,
        error: "Flow is ending soon. Cannot join.",
      };
    }

    // Check for required pre-join phases (ice-breaker, check-in)
    // These must be completed before joining the current phase
    const currentPhaseIndex = instance.currentPhaseIndex;
    const preJoinPhases = instance.flow.phases
      .slice(0, currentPhaseIndex)
      .filter(
        (phase) => phase.type === "ice-breaker" || phase.type === "check-in"
      );

    // Check if user has completed all required pre-join phases
    if (preJoinPhases.length > 0) {
      const userPhaseProgress = await prisma.focusFlowPhaseProgress.findMany({
        where: {
          instanceId: validated.instanceId,
          userId: user.id,
          phaseId: { in: preJoinPhases.map((p) => p.id) },
        },
      });

      const completedPhaseIds = new Set(
        userPhaseProgress
          .filter((p) => p.completed && p.response)
          .map((p) => p.phaseId)
      );

      const incompletePhases = preJoinPhases.filter(
        (p) => !completedPhaseIds.has(p.id)
      );

      if (incompletePhases.length > 0) {
        // Return special error code that UI can check for
        // The error message will contain JSON with phase information
        return {
          success: false,
          error: `PRE_JOIN_PHASES_REQUIRED:${JSON.stringify({
            incompletePhases: incompletePhases.map((phase) => ({
              id: phase.id,
              type: phase.type,
              name: phase.name,
              description: phase.description,
              prompt: phase.prompt,
              order: phase.order,
            })),
            currentPhase: currentPhase
              ? {
                  id: currentPhase.phase.id,
                  type: currentPhase.phase.type,
                  name: currentPhase.phase.name,
                  remainingSeconds,
                }
              : null,
          })}`,
        };
      }
    }

    // Add user as participant
    await prisma.focusFlowParticipant.create({
      data: {
        instanceId: validated.instanceId,
        userId: user.id,
        joinedAt: new Date(),
      },
    });

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (instance.podId) {
      revalidatePath(`/portal/pods/${instance.podId}`);
    }
    revalidatePath("/portal/discover");

    return {
      success: true,
      data: {
        id: validated.instanceId,
        currentPhaseRemainingSeconds: remainingSeconds,
        leftPreviousInstance,
      },
    };
  } catch (error) {
    console.error("Error joining flow instance:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to join flow instance" };
  }
}

/**
 * Gets the active flow instance for a pod
 */
export async function getActivePodFlowInstance(podId: string) {
  const pod = await prisma.pod.findUnique({
    where: { id: podId },
    include: {
      activeFlowInstance: {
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
          creator: {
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
          phaseProgress: {
            where: {
              endedAt: null,
            },
            include: {
              phase: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
            },
            orderBy: {
              startedAt: "desc",
            },
            take: 1,
          },
        },
      },
    },
  });

  if (!pod?.activeFlowInstance || pod.activeFlowInstance.completed) {
    return null;
  }

  const instance = pod.activeFlowInstance;
  const currentPhaseProgress = instance.phaseProgress[0];
  let remainingSeconds = 0;

  if (currentPhaseProgress) {
    remainingSeconds = getPhaseRemainingTime(
      currentPhaseProgress.startedAt,
      currentPhaseProgress.phase.duration
    );
  }

  return {
    id: instance.id,
    flow: instance.flow,
    startedAt: instance.startedAt,
    currentPhaseIndex: instance.currentPhaseIndex,
    remainingSeconds,
    creator: instance.creator,
    participants: instance.participants.map((p) => ({
      id: p.user.id,
      name: p.user.name,
      image: p.user.image,
      joinedAt: p.joinedAt,
    })),
    currentPhase: currentPhaseProgress
      ? {
          id: currentPhaseProgress.phase.id,
          type: currentPhaseProgress.phase.type,
          name: currentPhaseProgress.phase.name,
          description: currentPhaseProgress.phase.description,
          prompt: currentPhaseProgress.phase.prompt,
          duration: currentPhaseProgress.phase.duration,
          musicUrl: currentPhaseProgress.phase.musicUrl,
          startedAt: currentPhaseProgress.startedAt,
          remainingSeconds,
        }
      : null,
  };
}

/**
 * Calculates remaining time for a phase
 */
function getPhaseRemainingTime(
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
 * Gets remaining time for current phase (public function)
 */
export async function getCurrentPhaseRemainingTime(instanceId: string) {
  const instance = await prisma.focusFlowInstance.findUnique({
    where: { id: instanceId },
    include: {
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

  if (!instance || instance.completed || instance.phaseProgress.length === 0) {
    return null;
  }

  const currentPhase = instance.phaseProgress[0];
  return getPhaseRemainingTime(
    currentPhase.startedAt,
    currentPhase.phase.duration
  );
}

/**
 * Submits a phase response (for ice-breaker, check-in phases)
 */
export async function submitPhaseResponse(
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = submitPhaseResponseSchema.parse(data);

    const instance = await prisma.focusFlowInstance.findUnique({
      where: { id: validated.instanceId },
      include: {
        pod: true,
        participants: true,
        phaseProgress: {
          where: {
            phaseId: validated.phaseId,
            userId: user.id,
          },
        },
      },
    });

    if (!instance) {
      return { success: false, error: "Flow instance not found" };
    }

    if (instance.completed) {
      return { success: false, error: "Flow instance has already ended" };
    }

    // For pre-join phases (ice-breaker, check-in), allow non-participants to submit
    // Check if this is a pre-join phase
    const phase = await prisma.focusFlowPhase.findUnique({
      where: { id: validated.phaseId },
    });

    if (!phase) {
      return { success: false, error: "Phase not found" };
    }

    const isPreJoinPhase =
      phase.type === "ice-breaker" || phase.type === "check-in";

    // If not a pre-join phase, user must be a participant
    if (!isPreJoinPhase) {
      const participant = instance.participants.find(
        (p) => p.userId === user.id && !p.leftAt
      );
      if (!participant) {
        return {
          success: false,
          error: "You are not a participant in this flow instance",
        };
      }
    }

    // Update or create phase progress
    const existingProgress = instance.phaseProgress[0];
    if (existingProgress) {
      await prisma.focusFlowPhaseProgress.update({
        where: { id: existingProgress.id },
        data: {
          response: validated.response,
        },
      });
    } else {
      await prisma.focusFlowPhaseProgress.create({
        data: {
          instanceId: validated.instanceId,
          phaseId: validated.phaseId,
          userId: user.id,
          response: validated.response,
          startedAt: new Date(),
          completed: false,
        },
      });
    }

    // Create check-in from this phase response if there's a pod
    if (instance.podId) {
      await createCheckinFromFlowPrompt({
        userId: user.id,
        podId: instance.podId,
        flowInstanceId: validated.instanceId,
        phaseName: phase.name,
        phaseType: phase.type,
        prompt: phase.prompt,
        response: validated.response,
      });
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (instance.podId) {
      revalidatePath(`/portal/pods/${instance.podId}`);
    }

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error submitting phase response:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to submit phase response" };
  }
}

/**
 * Submits a phase outcome (for work, share phases)
 */
export async function submitPhaseOutcome(
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = submitPhaseOutcomeSchema.parse(data);

    const instance = await prisma.focusFlowInstance.findUnique({
      where: { id: validated.instanceId },
      include: {
        pod: true,
        participants: true,
        phaseProgress: {
          where: {
            phaseId: validated.phaseId,
            userId: user.id,
          },
        },
      },
    });

    if (!instance) {
      return { success: false, error: "Flow instance not found" };
    }

    // Check if user is a participant
    const participant = instance.participants.find(
      (p) => p.userId === user.id && !p.leftAt
    );
    if (!participant) {
      return {
        success: false,
        error: "You are not a participant in this flow instance",
      };
    }

    // Get phase information
    const phase = await prisma.focusFlowPhase.findUnique({
      where: { id: validated.phaseId },
    });

    if (!phase) {
      return { success: false, error: "Phase not found" };
    }

    // Update or create phase progress
    const existingProgress = instance.phaseProgress[0];
    if (existingProgress) {
      await prisma.focusFlowPhaseProgress.update({
        where: { id: existingProgress.id },
        data: {
          outcome: validated.outcome,
        },
      });
    } else {
      await prisma.focusFlowPhaseProgress.create({
        data: {
          instanceId: validated.instanceId,
          phaseId: validated.phaseId,
          userId: user.id,
          outcome: validated.outcome,
          startedAt: new Date(),
          completed: false,
        },
      });
    }

    // Create check-in from this phase outcome if there's a pod
    if (instance.podId) {
      await createCheckinFromFlowPrompt({
        userId: user.id,
        podId: instance.podId,
        flowInstanceId: validated.instanceId,
        phaseName: phase.name,
        phaseType: phase.type,
        prompt: phase.prompt,
        response: validated.outcome,
      });
    }

    // Post outcome to pod chat if session has a pod
    if (instance.podId && instance.pod?.streamChannelId) {
      try {
        const userName = user.name || "Someone";
        await streamChatProvider.sendSessionOutcome(
          instance.pod.streamChannelId,
          user.id,
          userName,
          validated.outcome
        );
      } catch (streamError) {
        console.error("Error posting outcome to chat:", streamError);
      }
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (instance.podId) {
      revalidatePath(`/portal/pods/${instance.podId}`);
    }

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error submitting phase outcome:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to submit phase outcome" };
  }
}

/**
 * Progresses to the next phase (pod leader only, or automatic)
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex phase progression logic required
export async function progressToNextPhase(
  data: unknown
): Promise<
  ActionResult<{ nextPhaseId: string | null; flowCompleted: boolean }>
> {
  try {
    const user = await requireAuth();
    const validated = progressToNextPhaseSchema.parse(data);

    const instance = await prisma.focusFlowInstance.findUnique({
      where: { id: validated.instanceId },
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
        pod: {
          include: {
            members: true,
          },
        },
        phaseProgress: {
          where: {
            endedAt: null,
          },
        },
      },
    });

    if (!instance) {
      return { success: false, error: "Flow instance not found" };
    }

    if (instance.completed) {
      return { success: false, error: "Flow instance has already ended" };
    }

    // Check if user is pod owner (for manual progression)
    if (instance.podId) {
      const podMember = instance.pod?.members.find((m) => m.userId === user.id);
      if (!podMember || podMember.role !== "owner") {
        return {
          success: false,
          error: "Only pod owners can manually progress phases",
        };
      }
    } else if (instance.userId !== user.id) {
      return { success: false, error: "Unauthorized" };
    }

    const now = new Date();
    const currentPhaseIndex = instance.currentPhaseIndex;
    const phases = instance.flow.phases;

    // Mark current phase as completed
    if (instance.phaseProgress.length > 0) {
      await prisma.focusFlowPhaseProgress.updateMany({
        where: {
          instanceId: validated.instanceId,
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
        where: { id: validated.instanceId },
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

        // Update pod streak
        await updatePodStreak(instance.podId);
      }

      revalidatePath("/portal/sessions");
      revalidatePath("/portal");
      if (instance.podId) {
        revalidatePath(`/portal/pods/${instance.podId}`);
      }

      return {
        success: true,
        data: { nextPhaseId: null, flowCompleted: true },
      };
    }

    // Start next phase
    const nextPhase = phases[nextPhaseIndex];
    await prisma.$transaction([
      prisma.focusFlowInstance.update({
        where: { id: validated.instanceId },
        data: {
          currentPhaseIndex: nextPhaseIndex,
        },
      }),
      prisma.focusFlowPhaseProgress.create({
        data: {
          instanceId: validated.instanceId,
          phaseId: nextPhase.id,
          startedAt: now,
          completed: false,
        },
      }),
    ]);

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (instance.podId) {
      revalidatePath(`/portal/pods/${instance.podId}`);
    }

    return {
      success: true,
      data: { nextPhaseId: nextPhase.id, flowCompleted: false },
    };
  } catch (error) {
    console.error("Error progressing to next phase:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to progress to next phase" };
  }
}

/**
 * Ends a flow instance (pod owner/creator only)
 */
export async function endFlowInstance(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = endFlowInstanceSchema.parse(data);

    const instance = await prisma.focusFlowInstance.findUnique({
      where: { id: validated.instanceId },
      include: {
        pod: {
          include: {
            members: true,
          },
        },
        participants: true,
      },
    });

    if (!instance) {
      return { success: false, error: "Flow instance not found" };
    }

    if (instance.completed) {
      return { success: false, error: "Flow instance already completed" };
    }

    // Check if user is pod owner or flow creator
    if (instance.podId) {
      const podMember = instance.pod?.members.find((m) => m.userId === user.id);
      if (
        !podMember ||
        (podMember.role !== "owner" && instance.userId !== user.id)
      ) {
        return {
          success: false,
          error: "Only pod owners or flow creators can end the flow",
        };
      }
    } else if (instance.userId !== user.id) {
      return { success: false, error: "Unauthorized" };
    }

    const now = new Date();

    // Mark all active phases as completed
    await prisma.focusFlowPhaseProgress.updateMany({
      where: {
        instanceId: validated.instanceId,
        endedAt: null,
      },
      data: {
        endedAt: now,
        completed: true,
      },
    });

    // Mark all participants as left
    await prisma.focusFlowParticipant.updateMany({
      where: {
        instanceId: validated.instanceId,
        leftAt: null,
      },
      data: {
        leftAt: now,
      },
    });

    // Mark flow instance as completed and clear pod's active flow instance
    const transactionOps: Prisma.PrismaPromise<unknown>[] = [
      prisma.focusFlowInstance.update({
        where: { id: validated.instanceId },
        data: {
          completed: true,
          endedAt: now,
        },
      }),
    ];
    if (instance.podId) {
      transactionOps.push(
        prisma.pod.update({
          where: { id: instance.podId },
          data: { activeFlowInstanceId: null },
        })
      );
    }
    await prisma.$transaction(transactionOps);

    // Update pod streak if applicable
    if (instance.podId) {
      await updatePodStreak(instance.podId);
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (instance.podId) {
      revalidatePath(`/portal/pods/${instance.podId}`);
    }

    return { success: true, data: { id: validated.instanceId } };
  } catch (error) {
    console.error("Error ending flow instance:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to end flow instance" };
  }
}

/**
 * Gets all active flow instances across all pods
 */
export async function getAllActiveFlowInstances() {
  const _now = new Date();

  const instances = await prisma.focusFlowInstance.findMany({
    where: {
      completed: false,
      podId: { not: null },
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
      creator: {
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
    orderBy: {
      startedAt: "desc",
    },
  });

  // Filter and format active instances
  const activeInstances = instances
    .map((instance) => {
      const currentPhase = instance.phaseProgress[0];
      if (!currentPhase) {
        return null;
      }

      const remainingSeconds = getPhaseRemainingTime(
        currentPhase.startedAt,
        currentPhase.phase.duration
      );

      if (
        remainingSeconds <= 0 &&
        instance.currentPhaseIndex >= instance.flow.phases.length - 1
      ) {
        return null;
      }

      return {
        id: instance.id,
        flow: {
          id: instance.flow.id,
          name: instance.flow.name,
        },
        startedAt: instance.startedAt,
        currentPhaseIndex: instance.currentPhaseIndex,
        remainingSeconds,
        pod: {
          id: instance.pod?.id,
          name: instance.pod?.name,
          focusMusicUrl: instance.pod?.focusMusicUrl,
          memberCount: instance.pod?.members.length,
        },
        creator: instance.creator,
        participants: instance.participants.map((p) => ({
          id: p.user.id,
          name: p.user.name,
          image: p.user.image,
          joinedAt: p.joinedAt,
        })),
        participantCount: instance.participants.length,
        currentPhase: {
          id: currentPhase.phase.id,
          type: currentPhase.phase.type,
          name: currentPhase.phase.name,
          musicUrl: currentPhase.phase.musicUrl,
        },
      };
    })
    .filter(
      (instance): instance is NonNullable<typeof instance> => instance !== null
    );

  return activeInstances;
}

/**
 * Completes a phase prompt (called when phase ends)
 * Creates a check-in if linked to a POD
 */
export async function completePhasePrompt(
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = submitPhaseResponseSchema.parse(data);

    const instance = await prisma.focusFlowInstance.findUnique({
      where: { id: validated.instanceId },
      include: {
        pod: true,
        flow: {
          include: {
            phases: true,
          },
        },
      },
    });

    if (!instance) {
      return { success: false, error: "Flow instance not found" };
    }

    const phase = instance.flow.phases.find((p) => p.id === validated.phaseId);
    if (!phase) {
      return { success: false, error: "Phase not found" };
    }

    // Check if user already has a response for this phase
    const _existingProgress = await prisma.focusFlowPhaseProgress.findFirst({
      where: {
        instanceId: validated.instanceId,
        phaseId: validated.phaseId,
        userId: user.id,
      },
    });

    // Update phase progress with response
    await submitPhaseResponse({
      instanceId: validated.instanceId,
      phaseId: validated.phaseId,
      response: validated.response,
    });

    // Note: submitPhaseResponse already creates a check-in if there's a pod
    // So we don't need to create another one here to avoid duplicates

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (instance.podId) {
      revalidatePath(`/portal/pods/${instance.podId}`);
    }

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error completing phase prompt:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to complete phase prompt" };
  }
}

/**
 * Completes a session prompt (called when session ends)
 * Creates a check-in if linked to a POD
 */
export async function completeSessionPrompt(
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = submitPhaseResponseSchema.parse(data); // Reuse schema for response

    // This will be called with sessionId instead of instanceId
    // We need to find the session or flow instance
    const session = await prisma.focusSession.findUnique({
      where: { id: validated.instanceId }, // Reusing instanceId field for sessionId
      include: {
        pod: true,
      },
    });

    if (!session) {
      return { success: false, error: "Session not found" };
    }

    // Update participant outcome
    const participant = await prisma.focusSessionParticipant.findUnique({
      where: {
        sessionId_userId: {
          sessionId: session.id,
          userId: user.id,
        },
      },
    });

    if (participant) {
      await prisma.focusSessionParticipant.update({
        where: { id: participant.id },
        data: {
          outcome: validated.response,
        },
      });
    }

    // If linked to a POD, create a check-in
    if (session.podId && validated.response) {
      try {
        await prisma.checkin.create({
          data: {
            userId: user.id,
            podId: session.podId,
            message: `Session reflection: ${validated.response}`,
          },
        });
      } catch (checkinError) {
        // Log but don't fail if check-in creation fails
        console.error(
          "Error creating check-in from session prompt:",
          checkinError
        );
      }
    }

    revalidatePath("/portal/sessions");
    revalidatePath("/portal");
    if (session.podId) {
      revalidatePath(`/portal/pods/${session.podId}`);
    }

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error completing session prompt:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to complete session prompt" };
  }
}
