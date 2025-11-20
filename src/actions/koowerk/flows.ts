"use server";

import { revalidatePath } from "next/cache";
import { defaultTemplates } from "@/lib/koowerk/flow-templates";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import {
  createFlowSchema,
  updateFlowSchema,
} from "@/lib/validations/koowerk.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Creates a new focus flow for a pod
 */
export async function createFlow(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireAuth();
    const validated = createFlowSchema.parse(data);

    // Check if user is a member of the pod
    const podMember = await prisma.podMember.findUnique({
      where: {
        userId_podId: {
          userId: user.id,
          podId: validated.podId,
        },
      },
      include: {
        pod: true,
      },
    });

    if (!podMember) {
      return { success: false, error: "You are not a member of this pod" };
    }

    // Only pod owners can create flows
    if (podMember.role !== "owner") {
      return { success: false, error: "Only pod owners can create flows" };
    }

    // Validate templateId if provided - if not found, set to null and continue
    // The flow can be created without a template reference since phases are copied
    let templateId: string | null = null;
    if (validated.templateId) {
      const template = await prisma.focusFlowTemplate.findUnique({
        where: { id: validated.templateId },
      });
      // Only set templateId if template exists, otherwise continue without it
      if (template) {
        templateId = validated.templateId;
      }
      // If template doesn't exist, templateId remains null and we continue
      // This allows flows to be created even if the template was deleted
    }

    // Create flow with phases
    const flow = await prisma.focusFlow.create({
      data: {
        podId: validated.podId,
        templateId,
        name: validated.name,
        description: validated.description || null,
        createdById: user.id,
        phases: {
          create: validated.phases.map((phase, index) => ({
            type: phase.type,
            name: phase.name,
            description: phase.description || null,
            prompt: phase.prompt || null,
            duration: phase.duration,
            order: phase.order !== undefined ? phase.order : index + 1,
            musicUrl: phase.musicUrl || null,
          })),
        },
      },
    });

    revalidatePath(`/portal/pods/${validated.podId}`);
    revalidatePath(`/portal/pods/${validated.podId}/flows`);

    return { success: true, data: { id: flow.id } };
  } catch (error) {
    console.error("Error creating flow:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create flow" };
  }
}

/**
 * Updates an existing focus flow
 */
export async function updateFlow(
  flowId: string,
  data: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();
    const validated = updateFlowSchema.parse(data);

    // Check if flow exists and user is the creator
    const flow = await prisma.focusFlow.findUnique({
      where: { id: flowId },
      include: {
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

    // Check if user is pod owner
    const podMember = flow.pod.members.find((m) => m.userId === user.id);
    if (!podMember || podMember.role !== "owner") {
      return { success: false, error: "Only pod owners can update flows" };
    }

    // Update flow
    const updateData: {
      name?: string;
      description?: string | null;
    } = {};

    if (validated.name !== undefined) {
      updateData.name = validated.name;
    }
    if (validated.description !== undefined) {
      updateData.description = validated.description || null;
    }

    await prisma.$transaction(async (tx) => {
      // Update flow
      if (Object.keys(updateData).length > 0) {
        await tx.focusFlow.update({
          where: { id: flowId },
          data: updateData,
        });
      }

      // Update phases if provided
      if (validated.phases) {
        // Delete existing phases
        await tx.focusFlowPhase.deleteMany({
          where: { flowId },
        });

        // Create new phases
        await tx.focusFlowPhase.createMany({
          data: validated.phases.map((phase, index) => ({
            flowId,
            type: phase.type,
            name: phase.name,
            description: phase.description || null,
            prompt: phase.prompt || null,
            duration: phase.duration,
            order: phase.order !== undefined ? phase.order : index + 1,
            musicUrl: phase.musicUrl || null,
          })),
        });
      }
    });

    revalidatePath(`/portal/pods/${flow.podId}`);
    revalidatePath(`/portal/pods/${flow.podId}/flows`);
    revalidatePath(`/portal/pods/${flow.podId}/flows/${flowId}`);

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error updating flow:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update flow" };
  }
}

/**
 * Deletes a focus flow
 */
export async function deleteFlow(flowId: string): Promise<ActionResult<void>> {
  try {
    const user = await requireAuth();

    const flow = await prisma.focusFlow.findUnique({
      where: { id: flowId },
      include: {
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

    // Check if user is pod owner
    const podMember = flow.pod.members.find((m) => m.userId === user.id);
    if (!podMember || podMember.role !== "owner") {
      return { success: false, error: "Only pod owners can delete flows" };
    }

    // Check if flow has active instances
    const activeInstance = await prisma.focusFlowInstance.findFirst({
      where: {
        flowId,
        completed: false,
      },
    });

    if (activeInstance) {
      return {
        success: false,
        error: "Cannot delete flow with active instances",
      };
    }

    await prisma.focusFlow.delete({
      where: { id: flowId },
    });

    revalidatePath(`/portal/pods/${flow.podId}`);
    revalidatePath(`/portal/pods/${flow.podId}/flows`);

    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting flow:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to delete flow" };
  }
}

/**
 * Gets all flows for a pod
 */
export async function getPodFlows(podId: string) {
  const flows = await prisma.focusFlow.findMany({
    where: { podId },
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      phases: {
        orderBy: {
          order: "asc",
        },
      },
      template: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
      _count: {
        select: {
          instances: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return flows;
}

/**
 * Gets a single flow with all details
 */
export async function getFlow(flowId: string) {
  const flow = await prisma.focusFlow.findUnique({
    where: { id: flowId },
    include: {
      pod: {
        select: {
          id: true,
          name: true,
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      phases: {
        orderBy: {
          order: "asc",
        },
      },
      template: {
        select: {
          id: true,
          name: true,
          description: true,
          icon: true,
        },
      },
    },
  });

  return flow;
}

/**
 * Seeds default templates into the database
 * This should be called during migration or setup
 */
export async function seedFlowTemplates() {
  const templates = defaultTemplates;

  for (const template of templates) {
    // Check if template already exists
    const existing = await prisma.focusFlowTemplate.findUnique({
      where: { name: template.name },
    });

    if (existing) {
      continue;
    }

    // Create template with phases
    await prisma.focusFlowTemplate.create({
      data: {
        name: template.name,
        description: template.description,
        icon: template.icon || null,
        isSystem: true,
        phases: {
          create: template.phases.map((phase) => ({
            type: phase.type,
            name: phase.name,
            description: phase.description || null,
            prompt: phase.prompt || null,
            duration: phase.duration,
            order: phase.order,
            musicUrl: phase.musicUrl || null,
          })),
        },
      },
    });
  }
}

/**
 * Gets all system templates
 */
export async function getSystemTemplates() {
  const templates = await prisma.focusFlowTemplate.findMany({
    where: { isSystem: true },
    include: {
      phases: {
        orderBy: {
          order: "asc",
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  return templates;
}
