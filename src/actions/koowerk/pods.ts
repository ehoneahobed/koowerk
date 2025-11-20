"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { streamChatProvider } from "@/lib/stream";
import {
  createPodSchema,
  updatePodSchema,
} from "@/lib/validations/koowerk.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Creates a new pod and Stream channel
 */
export async function createPod(
  data: unknown
): Promise<ActionResult<{ id: string; streamChannelId: string | null }>> {
  try {
    const user = await requireAuth();
    const validated = createPodSchema.parse(data);

    // Check if user is already in too many pods (optional limit)
    const userPodCount = await prisma.podMember.count({
      where: { userId: user.id },
    });

    if (userPodCount >= 10) {
      return {
        success: false,
        error: "You are already in the maximum number of pods (10)",
      };
    }

    // Create pod
    const pod = await prisma.pod.create({
      data: {
        name: validated.name,
        maxMembers: validated.maxMembers,
      },
    });

    // Create Stream channel for the pod
    let streamChannelId: string | null = null;
    try {
      const channel = await streamChatProvider.createChannel({
        channelId: pod.id,
        name: validated.name,
        members: [user.id],
        createdById: user.id,
      });
      streamChannelId = channel.id;

      // Update pod with Stream channel ID
      await prisma.pod.update({
        where: { id: pod.id },
        data: { streamChannelId },
      });
    } catch (streamError) {
      console.error("Error creating Stream channel:", streamError);
      // Continue without Stream channel - pod is still created
    }

    // Add creator as owner
    await prisma.podMember.create({
      data: {
        userId: user.id,
        podId: pod.id,
        role: "owner",
      },
    });

    revalidatePath("/portal/pods");
    revalidatePath("/portal");

    return {
      success: true,
      data: { id: pod.id, streamChannelId },
    };
  } catch (error) {
    console.error("Error creating pod:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create pod" };
  }
}

/**
 * Joins a pod
 */
export async function joinPod(
  podId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();

    // Check if pod exists
    const pod = await prisma.pod.findUnique({
      where: { id: podId },
      include: { members: true },
    });

    if (!pod) {
      return { success: false, error: "Pod not found" };
    }

    // Check if user is already a member
    const existingMember = pod.members.find((m) => m.userId === user.id);
    if (existingMember) {
      return { success: false, error: "You are already a member of this pod" };
    }

    // Check member limit
    if (pod.members.length >= pod.maxMembers) {
      return {
        success: false,
        error: `Pod is full (${pod.maxMembers} members)`,
      };
    }

    // Add user to pod
    const member = await prisma.podMember.create({
      data: {
        userId: user.id,
        podId: pod.id,
        role: "member",
      },
    });

    // Add user to Stream channel if it exists
    if (pod.streamChannelId) {
      try {
        await streamChatProvider.addUserToChannel(pod.streamChannelId, user.id);
      } catch (streamError) {
        console.error("Error adding user to Stream channel:", streamError);
        // Continue - user is still added to pod
      }
    }

    revalidatePath("/portal/pods");
    revalidatePath(`/portal/pods/${podId}`);

    return { success: true, data: { id: member.id } };
  } catch (error) {
    console.error("Error joining pod:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to join pod" };
  }
}

/**
 * Leaves a pod
 */
export async function leavePod(podId: string): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();

    const pod = await prisma.pod.findUnique({
      where: { id: podId },
      include: { members: true },
    });

    if (!pod) {
      return { success: false, error: "Pod not found" };
    }

    const member = pod.members.find((m) => m.userId === user.id);
    if (!member) {
      return { success: false, error: "You are not a member of this pod" };
    }

    // Don't allow owner to leave if they're the only member
    if (member.role === "owner" && pod.members.length === 1) {
      return {
        success: false,
        error: "Cannot leave pod as the only owner. Delete the pod instead.",
      };
    }

    // Remove user from pod
    await prisma.podMember.delete({
      where: { id: member.id },
    });

    // Remove user from Stream channel if it exists
    if (pod.streamChannelId) {
      try {
        await streamChatProvider.removeUserFromChannel(
          pod.streamChannelId,
          user.id
        );
      } catch (streamError) {
        console.error("Error removing user from Stream channel:", streamError);
        // Continue - user is still removed from pod
      }
    }

    revalidatePath("/portal/pods");
    revalidatePath(`/portal/pods/${podId}`);

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error leaving pod:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to leave pod" };
  }
}

/**
 * Gets a pod with members
 */
export async function getPod(podId: string) {
  const pod = await prisma.pod.findUnique({
    where: { id: podId },
    include: {
      members: {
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

  if (!pod) {
    return null;
  }

  return {
    id: pod.id,
    name: pod.name,
    maxMembers: pod.maxMembers,
    streamChannelId: pod.streamChannelId,
    focusMusicUrl: pod.focusMusicUrl,
    todayRitualFocusTrack: pod.todayRitualFocusTrack,
    todayRitualPrompt: pod.todayRitualPrompt,
    todayRitualIntention: pod.todayRitualIntention,
    todayRitualUpdatedAt: pod.todayRitualUpdatedAt,
    ritualCompletionCount: pod.ritualCompletionCount,
    favoriteRitualPattern: pod.favoriteRitualPattern,
    averageAttendance: pod.averageAttendance,
    currentStreak: pod.currentStreak,
    longestStreak: pod.longestStreak,
    lastRitualDate: pod.lastRitualDate,
    createdAt: pod.createdAt,
    members: pod.members.map((m) => ({
      id: m.id,
      role: m.role,
      joinedAt: m.joinedAt,
      user: m.user,
    })),
  };
}

/**
 * Gets all pods a user belongs to
 */
export async function getUserPods(userId: string) {
  const pods = await prisma.pod.findMany({
    where: {
      members: {
        some: {
          userId,
        },
      },
    },
    include: {
      members: {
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
      _count: {
        select: {
          members: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return pods.map((pod) => ({
    id: pod.id,
    name: pod.name,
    maxMembers: pod.maxMembers,
    streamChannelId: pod.streamChannelId,
    createdAt: pod.createdAt,
    memberCount: pod._count.members,
    members: pod.members.map((m) => ({
      id: m.id,
      role: m.role,
      joinedAt: m.joinedAt,
      user: m.user,
    })),
  }));
}

/**
 * Updates pod settings (owner only)
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex validation logic required
export async function updatePodSettings(
  podId: string,
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = updatePodSchema.parse(data);

    const pod = await prisma.pod.findUnique({
      where: { id: podId },
      include: { members: true },
    });

    if (!pod) {
      return { success: false, error: "Pod not found" };
    }

    const member = pod.members.find((m) => m.userId === user.id);
    if (!member || member.role !== "owner") {
      return { success: false, error: "Only pod owners can update settings" };
    }

    // Validate maxMembers if being updated
    if (
      validated.maxMembers !== undefined &&
      pod.members.length > validated.maxMembers
    ) {
      return {
        success: false,
        error: `Cannot set max members below current member count (${pod.members.length})`,
      };
    }

    const updateData: {
      name?: string;
      maxMembers?: number;
      focusMusicUrl?: string | null;
      todayRitualFocusTrack?: string | null;
      todayRitualPrompt?: string | null;
      todayRitualIntention?: string | null;
      todayRitualUpdatedAt?: Date | null;
    } = {};

    if (validated.name !== undefined) {
      updateData.name = validated.name;
    }
    if (validated.maxMembers !== undefined) {
      updateData.maxMembers = validated.maxMembers;
    }
    if (validated.focusMusicUrl !== undefined) {
      updateData.focusMusicUrl =
        validated.focusMusicUrl === "" ? null : validated.focusMusicUrl;
    }
    if (validated.todayRitualFocusTrack !== undefined) {
      updateData.todayRitualFocusTrack =
        validated.todayRitualFocusTrack === "" ||
        validated.todayRitualFocusTrack === null
          ? null
          : validated.todayRitualFocusTrack;
      // Update timestamp if any ritual field is being set
      if (
        validated.todayRitualFocusTrack !== "" &&
        validated.todayRitualFocusTrack !== null
      ) {
        updateData.todayRitualUpdatedAt = new Date();
      }
    }
    if (validated.todayRitualPrompt !== undefined) {
      updateData.todayRitualPrompt =
        validated.todayRitualPrompt === "" ||
        validated.todayRitualPrompt === null
          ? null
          : validated.todayRitualPrompt;
      if (
        validated.todayRitualPrompt !== "" &&
        validated.todayRitualPrompt !== null
      ) {
        updateData.todayRitualUpdatedAt = new Date();
      }
    }
    if (validated.todayRitualIntention !== undefined) {
      updateData.todayRitualIntention =
        validated.todayRitualIntention === "" ||
        validated.todayRitualIntention === null
          ? null
          : validated.todayRitualIntention;
      if (
        validated.todayRitualIntention !== "" &&
        validated.todayRitualIntention !== null
      ) {
        updateData.todayRitualUpdatedAt = new Date();
      }
    }

    await prisma.pod.update({
      where: { id: podId },
      data: updateData,
    });

    revalidatePath("/portal/pods");
    revalidatePath(`/portal/pods/${podId}`);

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error updating pod settings:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update pod settings" };
  }
}

/**
 * Ensures a pod has a Stream channel (creates one if missing)
 */
export async function ensureStreamChannel(podId: string): Promise<{
  success: boolean;
  streamChannelId: string | null;
  error?: string;
}> {
  try {
    const pod = await prisma.pod.findUnique({
      where: { id: podId },
      include: { members: true },
    });

    if (!pod) {
      return { success: false, streamChannelId: null, error: "Pod not found" };
    }

    // If channel already exists, return it
    if (pod.streamChannelId) {
      return { success: true, streamChannelId: pod.streamChannelId };
    }

    // Create Stream channel
    try {
      const memberIds = pod.members.map((m) => m.userId);
      const owner = pod.members.find((m) => m.role === "owner");
      if (!owner) {
        throw new Error("Pod must have an owner to create Stream channel");
      }

      const channel = await streamChatProvider.createChannel({
        channelId: pod.id,
        name: pod.name,
        members: memberIds,
        createdById: owner.userId,
      });

      // Update pod with Stream channel ID
      await prisma.pod.update({
        where: { id: pod.id },
        data: { streamChannelId: channel.id },
      });

      return { success: true, streamChannelId: channel.id };
    } catch (streamError) {
      console.error("Error creating Stream channel:", streamError);
      return {
        success: false,
        streamChannelId: null,
        error:
          streamError instanceof Error
            ? streamError.message
            : "Failed to create Stream channel",
      };
    }
  } catch (error) {
    console.error("Error ensuring Stream channel:", error);
    return {
      success: false,
      streamChannelId: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Deletes a pod (owner only)
 */
export async function deletePod(podId: string): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();

    const pod = await prisma.pod.findUnique({
      where: { id: podId },
      include: { members: true },
    });

    if (!pod) {
      return { success: false, error: "Pod not found" };
    }

    const member = pod.members.find((m) => m.userId === user.id);
    if (!member || member.role !== "owner") {
      return { success: false, error: "Only pod owners can delete pods" };
    }

    // Delete pod (cascade will handle members, checkins, sessions)
    await prisma.pod.delete({
      where: { id: podId },
    });

    revalidatePath("/portal/pods");
    revalidatePath("/portal");

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting pod:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to delete pod" };
  }
}

/**
 * Calculates and updates pod ritual stats from completed sessions
 * This should be called when sessions complete
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex ritual calculation logic required
export async function updatePodRitualStats(podId: string): Promise<void> {
  try {
    // Count completed shared sessions for this pod
    const completedSessions = await prisma.focusSession.findMany({
      where: {
        podId,
        completed: true,
        isShared: true,
      },
      include: {
        participants: {
          where: {
            leftAt: null, // Only count participants who stayed until the end
          },
        },
      },
      orderBy: {
        endedAt: "desc",
      },
    });

    // Count completed flow instances for this pod
    const completedFlowInstances = await prisma.focusFlowInstance.findMany({
      where: {
        podId,
        completed: true,
      },
      include: {
        participants: {
          where: {
            leftAt: null, // Only count participants who stayed until the end
          },
        },
      },
      orderBy: {
        endedAt: "desc",
      },
    });

    // Combine sessions and flow instances for ritual completion count
    const ritualCompletionCount =
      completedSessions.length + completedFlowInstances.length;

    // Calculate average attendance (from both sessions and flow instances)
    let totalParticipants = 0;
    let ritualsWithParticipants = 0;
    for (const session of completedSessions) {
      if (session.participants.length > 0) {
        totalParticipants += session.participants.length;
        ritualsWithParticipants += 1;
      }
    }
    for (const flowInstance of completedFlowInstances) {
      if (flowInstance.participants.length > 0) {
        totalParticipants += flowInstance.participants.length;
        ritualsWithParticipants += 1;
      }
    }
    const averageAttendance =
      ritualsWithParticipants > 0
        ? totalParticipants / ritualsWithParticipants
        : null;

    // Get the most recent completed ritual date (from sessions or flow instances)
    const allRitualDates: Date[] = [];
    for (const s of completedSessions) {
      if (s.endedAt) {
        allRitualDates.push(s.endedAt);
      }
    }
    for (const f of completedFlowInstances) {
      if (f.endedAt) {
        allRitualDates.push(f.endedAt);
      }
    }
    const lastRitualDate =
      allRitualDates.length > 0
        ? allRitualDates.sort((a, b) => b.getTime() - a.getTime())[0]
        : null;

    // Calculate streak using getPodStreak
    const { getPodStreak } = await import("@/actions/koowerk/checkins");
    const currentStreak = await getPodStreak(podId);

    // Get longest streak (we'll calculate this by checking all completed rituals)
    // Count consecutive days with completed sessions or flow instances
    let longestStreak = 0;
    if (completedSessions.length > 0 || completedFlowInstances.length > 0) {
      const ritualDates = new Set<string>();
      for (const session of completedSessions) {
        if (session.endedAt) {
          const dateKey = session.endedAt.toISOString().split("T")[0];
          ritualDates.add(dateKey);
        }
      }
      for (const flowInstance of completedFlowInstances) {
        if (flowInstance.endedAt) {
          const dateKey = flowInstance.endedAt.toISOString().split("T")[0];
          ritualDates.add(dateKey);
        }
      }

      // Sort dates and find longest consecutive sequence
      const sortedDates = Array.from(ritualDates)
        .map((d) => new Date(d))
        .sort((a, b) => a.getTime() - b.getTime());

      let currentStreakCount = 0;
      let maxStreakCount = 0;
      let lastDate: Date | null = null;

      for (const date of sortedDates) {
        if (lastDate === null) {
          currentStreakCount = 1;
        } else {
          const daysDiff = Math.floor(
            (date.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
          );
          if (daysDiff === 1) {
            currentStreakCount += 1;
          } else {
            maxStreakCount = Math.max(maxStreakCount, currentStreakCount);
            currentStreakCount = 1;
          }
        }
        lastDate = date;
      }
      longestStreak = Math.max(maxStreakCount, currentStreakCount);
    }

    // Update pod with calculated stats
    await prisma.pod.update({
      where: { id: podId },
      data: {
        ritualCompletionCount,
        averageAttendance,
        currentStreak,
        longestStreak: Math.max(longestStreak, currentStreak), // Keep the highest
        lastRitualDate,
      },
    });

    // Note: revalidatePath is called by updatePodStreak when sessions complete
    // We don't call it here to avoid calling it during render
  } catch (error) {
    console.error("Error updating pod ritual stats:", error);
    // Don't throw - this is a background update
  }
}
