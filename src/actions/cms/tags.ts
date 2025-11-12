"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";
import { createTagSchema, updateTagSchema } from "@/lib/validations/cms.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Create a new tag
 */
export async function createTag(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = createTagSchema.parse(data);

    // Ensure slug is unique
    const existingTag = await prisma.tag.findUnique({
      where: { slug: validated.slug },
    });

    if (existingTag) {
      return { success: false, error: "Slug already exists" };
    }

    const tag = await prisma.tag.create({
      data: validated,
      select: { id: true },
    });

    revalidatePath("/portal/cms/tags");
    return { success: true, data: tag };
  } catch (error) {
    console.error("Error creating tag:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create tag" };
  }
}

/**
 * Update an existing tag
 */
export async function updateTag(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = updateTagSchema.parse(data);
    const { id, ...tagData } = validated;

    const existingTag = await prisma.tag.findUnique({
      where: { id },
    });

    if (!existingTag) {
      return { success: false, error: "Tag not found" };
    }

    // Check slug uniqueness if changed
    if (tagData.slug !== existingTag.slug) {
      const slugExists = await prisma.tag.findUnique({
        where: { slug: tagData.slug },
      });

      if (slugExists) {
        return { success: false, error: "Slug already exists" };
      }
    }

    await prisma.tag.update({
      where: { id },
      data: tagData,
    });

    revalidatePath("/portal/cms/tags");
    return { success: true, data: { id } };
  } catch (error) {
    console.error("Error updating tag:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update tag" };
  }
}

/**
 * Delete a tag
 */
export async function deleteTag(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const tag = await prisma.tag.findUnique({
      where: { id },
      include: {
        posts: true,
      },
    });

    if (!tag) {
      return { success: false, error: "Tag not found" };
    }

    // Tags can be deleted even if they have posts (relationships are cascade deleted)
    await prisma.tag.delete({
      where: { id },
    });

    revalidatePath("/portal/cms/tags");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting tag:", error);
    return { success: false, error: "Failed to delete tag" };
  }
}

/**
 * Get a single tag by ID
 */
export async function getTag(id: string) {
  try {
    const tag = await prisma.tag.findUnique({
      where: { id },
      include: {
        posts: {
          include: {
            post: true,
          },
        },
      },
    });

    return tag;
  } catch (error) {
    console.error("Error getting tag:", error);
    return null;
  }
}

/**
 * Get all tags
 */
export async function getTags() {
  try {
    const tags = await prisma.tag.findMany({
      include: {
        _count: {
          select: {
            posts: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return tags;
  } catch (error) {
    console.error("Error getting tags:", error);
    return [];
  }
}
