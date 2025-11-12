"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";
import {
  createPageSchema,
  updatePageSchema,
} from "@/lib/validations/cms.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Create a new page
 */
export async function createPage(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = createPageSchema.parse(data);

    // Ensure slug is unique
    const existingPage = await prisma.page.findUnique({
      where: { slug: validated.slug },
    });

    if (existingPage) {
      return { success: false, error: "Slug already exists" };
    }

    const page = await prisma.page.create({
      data: {
        ...validated,
        authorId: session.user.id,
      },
      select: { id: true },
    });

    revalidatePath("/portal/cms/pages");
    return { success: true, data: page };
  } catch (error) {
    console.error("Error creating page:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create page" };
  }
}

/**
 * Update an existing page
 */
export async function updatePage(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = updatePageSchema.parse(data);
    const { id, ...pageData } = validated;

    // Check if page exists and user is author
    const existingPage = await prisma.page.findUnique({
      where: { id },
    });

    if (!existingPage) {
      return { success: false, error: "Page not found" };
    }

    if (existingPage.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    // Check slug uniqueness if changed
    if (pageData.slug !== existingPage.slug) {
      const slugExists = await prisma.page.findUnique({
        where: { slug: pageData.slug },
      });

      if (slugExists) {
        return { success: false, error: "Slug already exists" };
      }
    }

    await prisma.page.update({
      where: { id },
      data: pageData,
    });

    revalidatePath("/portal/cms/pages");
    revalidatePath(`/portal/cms/pages/${id}/edit`);
    return { success: true, data: { id } };
  } catch (error) {
    console.error("Error updating page:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update page" };
  }
}

/**
 * Delete a page
 */
export async function deletePage(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const page = await prisma.page.findUnique({
      where: { id },
    });

    if (!page) {
      return { success: false, error: "Page not found" };
    }

    if (page.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.page.delete({
      where: { id },
    });

    revalidatePath("/portal/cms/pages");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting page:", error);
    return { success: false, error: "Failed to delete page" };
  }
}

/**
 * Get a single page by ID
 */
export async function getPage(id: string) {
  try {
    const page = await prisma.page.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    });

    return page;
  } catch (error) {
    console.error("Error getting page:", error);
    return null;
  }
}

/**
 * Get pages with pagination and filters
 */
export async function getPages(options?: {
  page?: number;
  limit?: number;
  status?: "draft" | "published";
  search?: string;
}) {
  try {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: {
      status?: string;
      title?: { contains: string; mode: "insensitive" };
    } = {};

    if (options?.status) {
      where.status = options.status;
    }

    if (options?.search) {
      where.title = { contains: options.search, mode: "insensitive" };
    }

    const [pages, total] = await Promise.all([
      prisma.page.findMany({
        where,
        include: {
          author: {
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
      prisma.page.count({ where }),
    ]);

    return {
      pages,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    console.error("Error getting pages:", error);
    return {
      pages: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    };
  }
}

/**
 * Publish a page
 */
export async function publishPage(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const page = await prisma.page.findUnique({
      where: { id },
    });

    if (!page) {
      return { success: false, error: "Page not found" };
    }

    if (page.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.page.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: new Date(),
      },
    });

    revalidatePath("/portal/cms/pages");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error publishing page:", error);
    return { success: false, error: "Failed to publish page" };
  }
}

/**
 * Unpublish a page
 */
export async function unpublishPage(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const page = await prisma.page.findUnique({
      where: { id },
    });

    if (!page) {
      return { success: false, error: "Page not found" };
    }

    if (page.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.page.update({
      where: { id },
      data: {
        status: "draft",
      },
    });

    revalidatePath("/portal/cms/pages");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error unpublishing page:", error);
    return { success: false, error: "Failed to unpublish page" };
  }
}
