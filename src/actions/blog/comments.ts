"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

const createCommentSchema = z.object({
  postId: z.string(),
  content: z
    .string()
    .min(1, "Comment cannot be empty")
    .max(5000, "Comment is too long"),
  authorName: z.string().min(1, "Name is required").max(100),
  authorEmail: z.string().email("Invalid email address").optional(),
  parentId: z.string().optional(),
});

/**
 * Create a new comment (authenticated or anonymous)
 */
export async function createComment(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    const validated = createCommentSchema.parse(data);

    // For authenticated users, use their user info
    const authorId = session?.user?.id ?? null;
    const authorName = session?.user?.name ?? validated.authorName;
    const authorEmail = session?.user?.email ?? validated.authorEmail ?? null;

    // Verify post exists and is published
    const post = await prisma.post.findUnique({
      where: {
        id: validated.postId,
        status: "published",
      },
    });

    if (!post) {
      return { success: false, error: "Post not found" };
    }

    // Verify parent comment exists if replying
    if (validated.parentId) {
      const parent = await prisma.comment.findUnique({
        where: { id: validated.parentId },
      });

      if (!parent || parent.postId !== validated.postId) {
        return { success: false, error: "Invalid parent comment" };
      }
    }

    const comment = await prisma.comment.create({
      data: {
        postId: validated.postId,
        authorId,
        authorName,
        authorEmail,
        content: validated.content,
        parentId: validated.parentId,
        status: "pending", // Comments require moderation by default
      },
      select: { id: true },
    });

    revalidatePath(`/blog/${post.slug}`);
    return { success: true, data: comment };
  } catch (error) {
    console.error("Error creating comment:", error);
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues[0]?.message ?? "Validation failed",
      };
    }
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create comment" };
  }
}

/**
 * Get approved comments for a post (with replies)
 */
export async function getComments(postId: string) {
  try {
    const comments = await prisma.comment.findMany({
      where: {
        postId,
        status: "approved",
        parentId: null, // Only get top-level comments
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        replies: {
          where: {
            status: "approved",
          },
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
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return comments;
  } catch (error) {
    console.error("Error getting comments:", error);
    return [];
  }
}

/**
 * Moderate a comment (approve/reject) - admin only
 */
export async function moderateComment(
  id: string,
  status: "approved" | "rejected"
): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const comment = await prisma.comment.findUnique({
      where: { id },
      include: {
        post: true,
      },
    });

    if (!comment) {
      return { success: false, error: "Comment not found" };
    }

    await prisma.comment.update({
      where: { id },
      data: { status },
    });

    revalidatePath(`/blog/${comment.post.slug}`);
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error moderating comment:", error);
    return { success: false, error: "Failed to moderate comment" };
  }
}

/**
 * Delete a comment - admin or author only
 */
export async function deleteComment(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const comment = await prisma.comment.findUnique({
      where: { id },
      include: {
        post: true,
      },
    });

    if (!comment) {
      return { success: false, error: "Comment not found" };
    }

    // Only author or admin can delete
    if (comment.authorId !== session.user.id) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.comment.delete({
      where: { id },
    });

    revalidatePath(`/blog/${comment.post.slug}`);
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting comment:", error);
    return { success: false, error: "Failed to delete comment" };
  }
}
