"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

const createChatMessageSchema = z.object({
  podId: z.string().min(1, "Pod ID is required"),
  focusSessionId: z.string().optional(), // Optional - null for pod-level chat
  message: z
    .string()
    .min(1, "Message is required")
    .max(2000, "Message is too long (max 2000 characters)"),
});

/**
 * Creates a chat message (pod-level or session-specific)
 */
export async function createChatMessage(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = createChatMessageSchema.parse(data);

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

    // If session-specific, verify session exists and belongs to pod
    if (validated.focusSessionId) {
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
    }

    // Create chat message
    const chatMessage = await prisma.chatMessage.create({
      data: {
        userId: user.id,
        podId: validated.podId,
        focusSessionId: validated.focusSessionId || null,
        message: validated.message,
      },
    });

    revalidatePath(`/portal/pods/${validated.podId}`);
    if (validated.focusSessionId) {
      revalidatePath(
        `/portal/pods/${validated.podId}?session=${validated.focusSessionId}`
      );
    }

    return { success: true, data: { id: chatMessage.id } };
  } catch (error) {
    console.error("Error creating chat message:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create chat message" };
  }
}

/**
 * Gets chat messages for a pod (pod-level chat)
 */
export async function getPodChatMessages(podId: string, limit = 50) {
  const messages = await prisma.chatMessage.findMany({
    where: {
      podId,
      focusSessionId: null, // Only pod-level messages
    },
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
    },
  });

  // Reverse to show oldest first (for chat UI)
  return messages.reverse().map((m) => ({
    id: m.id,
    message: m.message,
    createdAt: m.createdAt,
    user: m.user,
  }));
}

/**
 * Gets chat messages for a specific focus session
 */
export async function getSessionChatMessages(
  focusSessionId: string,
  limit = 100
) {
  const messages = await prisma.chatMessage.findMany({
    where: {
      focusSessionId,
    },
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
    },
  });

  // Reverse to show oldest first (for chat UI)
  return messages.reverse().map((m) => ({
    id: m.id,
    message: m.message,
    createdAt: m.createdAt,
    user: m.user,
  }));
}

/**
 * Gets all chat messages for a pod (both pod-level and session-specific)
 * Useful for activity feeds
 */
export async function getAllPodChatMessages(podId: string, limit = 50) {
  const messages = await prisma.chatMessage.findMany({
    where: {
      podId,
    },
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
    },
  });

  return messages.map((m) => ({
    id: m.id,
    message: m.message,
    createdAt: m.createdAt,
    user: m.user,
    focusSession: m.focusSession,
    focusSessionId: m.focusSessionId,
  }));
}
