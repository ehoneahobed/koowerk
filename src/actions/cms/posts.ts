"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/actions/get-session";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import {
  createPostSchema,
  updatePostSchema,
} from "@/lib/validations/cms.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Create a new post
 */
export async function createPost(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = createPostSchema.parse(data);
    const { categoryIds, tagIds, ...postData } = validated;

    // Ensure slug is unique
    const existingPost = await prisma.post.findUnique({
      where: { slug: postData.slug },
    });

    if (existingPost) {
      return { success: false, error: "Slug already exists" };
    }

    // Create post with categories and tags
    const post = await prisma.post.create({
      data: {
        ...postData,
        authorId: session.user.id,
        categories: {
          create: categoryIds.map((categoryId) => ({
            categoryId,
          })),
        },
        tags: {
          create: tagIds.map((tagId) => ({
            tagId,
          })),
        },
      },
      select: { id: true },
    });

    revalidatePath("/portal/cms/posts");
    return { success: true, data: post };
  } catch (error) {
    console.error("Error creating post:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create post" };
  }
}

/**
 * Update an existing post
 */
export async function updatePost(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = updatePostSchema.parse(data);
    const { id, categoryIds, tagIds, ...postData } = validated;

    // Check if post exists and user is author
    const existingPost = await prisma.post.findUnique({
      where: { id },
    });

    if (!existingPost) {
      return { success: false, error: "Post not found" };
    }

    if (existingPost.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    // Check slug uniqueness if changed
    if (postData.slug !== existingPost.slug) {
      const slugExists = await prisma.post.findUnique({
        where: { slug: postData.slug },
      });

      if (slugExists) {
        return { success: false, error: "Slug already exists" };
      }
    }

    // Update post and relationships
    await prisma.$transaction([
      // Delete existing relationships
      prisma.postCategory.deleteMany({ where: { postId: id } }),
      prisma.postTag.deleteMany({ where: { postId: id } }),
      // Update post
      prisma.post.update({
        where: { id },
        data: {
          ...postData,
          categories: {
            create: categoryIds.map((categoryId) => ({
              categoryId,
            })),
          },
          tags: {
            create: tagIds.map((tagId) => ({
              tagId,
            })),
          },
        },
      }),
    ]);

    revalidatePath("/portal/cms/posts");
    revalidatePath(`/portal/cms/posts/${id}/edit`);
    return { success: true, data: { id } };
  } catch (error) {
    console.error("Error updating post:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update post" };
  }
}

/**
 * Delete a post
 */
export async function deletePost(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const post = await prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      return { success: false, error: "Post not found" };
    }

    if (post.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.post.delete({
      where: { id },
    });

    revalidatePath("/portal/cms/posts");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting post:", error);
    return { success: false, error: "Failed to delete post" };
  }
}

/**
 * Get a single post by ID
 */
export async function getPost(id: string) {
  try {
    const post = await prisma.post.findUnique({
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
        categories: {
          include: {
            category: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return post;
  } catch (error) {
    console.error("Error getting post:", error);
    return null;
  }
}

/**
 * Get posts with pagination and filters
 */
export async function getPosts(options?: {
  page?: number;
  limit?: number;
  status?: "draft" | "published";
  search?: string;
  categoryId?: string;
  tagId?: string;
}) {
  try {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = {};

    if (options?.status) {
      where.status = options.status;
    }

    if (options?.search) {
      where.title = { contains: options.search, mode: "insensitive" };
    }

    if (options?.categoryId) {
      where.categories = { some: { categoryId: options.categoryId } };
    }

    if (options?.tagId) {
      where.tags = { some: { tagId: options.tagId } };
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          categories: {
            include: {
              category: true,
            },
          },
          tags: {
            include: {
              tag: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.post.count({ where }),
    ]);

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    console.error("Error getting posts:", error);
    return {
      posts: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    };
  }
}

/**
 * Publish a post
 */
export async function publishPost(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const post = await prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      return { success: false, error: "Post not found" };
    }

    if (post.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.post.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: new Date(),
      },
    });

    revalidatePath("/portal/cms/posts");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error publishing post:", error);
    return { success: false, error: "Failed to publish post" };
  }
}

/**
 * Unpublish a post
 */
export async function unpublishPost(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const post = await prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      return { success: false, error: "Post not found" };
    }

    if (post.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.post.update({
      where: { id },
      data: {
        status: "draft",
      },
    });

    revalidatePath("/portal/cms/posts");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error unpublishing post:", error);
    return { success: false, error: "Failed to unpublish post" };
  }
}
