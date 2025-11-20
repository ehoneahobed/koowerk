"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/actions/get-session";
import type { Integration as PrismaIntegration } from "@/generated/prisma";
import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";

export type Integration = PrismaIntegration;

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

const updateIntegrationSchema = z.object({
  provider: z.enum([
    "ga4",
    "plausible",
    "posthog",
    "convertkit",
    "mailchimp",
    "resend",
    "webhook",
    "uploadthing",
    "uploadcare",
    "imagekit",
    "cloudinary",
  ]),
  apiKey: z.string().optional(),
  enabled: z.boolean(),
  config: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Get user's integrations
 */
export async function getIntegrations(userId: string) {
  try {
    const integrations = await prisma.integration.findMany({
      where: { userId },
      orderBy: { provider: "asc" },
    });

    return integrations;
  } catch (error) {
    console.error("Error getting integrations:", error);
    return [];
  }
}

/**
 * Update or create integration
 */
export async function updateIntegration(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = updateIntegrationSchema.parse(data);
    const { provider, apiKey, enabled, config } = validated;

    // For now, we'll store API keys as plain text
    // In production, you should encrypt them
    const integration = await prisma.integration.upsert({
      where: {
        userId_provider: {
          userId: session.user.id,
          provider,
        },
      },
      create: {
        userId: session.user.id,
        provider,
        apiKey: apiKey || null,
        enabled,
        config: config ? (config as Prisma.InputJsonValue) : Prisma.JsonNull,
      },
      update: {
        apiKey: apiKey !== undefined ? apiKey : undefined,
        enabled,
        config:
          config !== undefined ? (config as Prisma.InputJsonValue) : undefined,
      },
    });

    revalidatePath("/portal/settings/integrations");
    return { success: true, data: integration };
  } catch (error) {
    console.error("Error updating integration:", error);
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues[0]?.message ?? "Validation failed",
      };
    }
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update integration" };
  }
}

/**
 * Delete integration
 */
export async function deleteIntegration(
  provider: string
): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.integration.delete({
      where: {
        userId_provider: {
          userId: session.user.id,
          provider: provider as
            | "ga4"
            | "plausible"
            | "posthog"
            | "convertkit"
            | "mailchimp"
            | "resend"
            | "webhook"
            | "uploadthing"
            | "uploadcare"
            | "imagekit"
            | "cloudinary",
        },
      },
    });

    revalidatePath("/portal/settings/integrations");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting integration:", error);
    return { success: false, error: "Failed to delete integration" };
  }
}
