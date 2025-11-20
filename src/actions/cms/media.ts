"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";
import { createMediaSchema } from "@/lib/validations/cms.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Create media record
 */
export async function createMedia(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = createMediaSchema.parse(data);

    const media = await prisma.media.create({
      data: {
        ...validated,
        uploadedById: session.user.id,
      },
      select: { id: true },
    });

    revalidatePath("/portal/cms/media");
    return { success: true, data: media };
  } catch (error) {
    console.error("Error creating media:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create media" };
  }
}

/**
 * Delete media
 */
export async function deleteMedia(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const media = await prisma.media.findUnique({
      where: { id },
    });

    if (!media) {
      return { success: false, error: "Media not found" };
    }

    // Only allow deletion by uploader
    if (media.uploadedById !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    // Delete file from storage provider
    try {
      const { getMediaStorageProvider } = await import("@/lib/media-storage");
      const storageProvider = await getMediaStorageProvider(session.user.id);
      await storageProvider.delete(media.url);
    } catch (error) {
      // Log error but continue with database deletion
      console.error("Error deleting file from storage:", error);
    }

    // Delete media record from database
    await prisma.media.delete({
      where: { id },
    });

    revalidatePath("/portal/cms/media");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting media:", error);
    return { success: false, error: "Failed to delete media" };
  }
}

/**
 * Get a single media by ID
 */
export async function getMedia(id: string) {
  try {
    const media = await prisma.media.findUnique({
      where: { id },
      include: {
        uploadedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return media;
  } catch (error) {
    console.error("Error getting media:", error);
    return null;
  }
}

/**
 * Get media list with pagination and filters
 */
export async function getMediaList(options?: {
  page?: number;
  limit?: number;
  mimeType?: string;
  search?: string;
}) {
  try {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: {
      mimeType?: string;
      filename?: { contains: string; mode: "insensitive" };
    } = {};

    if (options?.mimeType) {
      where.mimeType = options.mimeType;
    }

    if (options?.search) {
      where.filename = { contains: options.search, mode: "insensitive" };
    }

    const [media, total] = await Promise.all([
      prisma.media.findMany({
        where,
        include: {
          uploadedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.media.count({ where }),
    ]);

    return {
      media,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    console.error("Error getting media list:", error);
    return {
      media: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    };
  }
}
