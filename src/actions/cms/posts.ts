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
 * Validates that all category IDs exist in the database
 */
async function validateCategoryIds(
  categoryIds: string[]
): Promise<ActionResult<void>> {
  if (categoryIds.length === 0) {
    return { success: true, data: undefined };
  }

  const existingCategories = await prisma.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true },
  });

  if (existingCategories.length !== categoryIds.length) {
    return { success: false, error: "One or more categories not found" };
  }

  return { success: true, data: undefined };
}

/**
 * Validates that all tag IDs exist in the database
 */
async function validateTagIds(tagIds: string[]): Promise<ActionResult<void>> {
  if (tagIds.length === 0) {
    return { success: true, data: undefined };
  }

  const existingTags = await prisma.tag.findMany({
    where: { id: { in: tagIds } },
    select: { id: true },
  });

  if (existingTags.length !== tagIds.length) {
    return { success: false, error: "One or more tags not found" };
  }

  return { success: true, data: undefined };
}

/**
 * Cleans optional string fields by converting empty strings to null
 */
function cleanOptionalString(value: string | undefined | null): string | null {
  if (!value || value.trim() === "") {
    return null;
  }
  return value.trim();
}

/**
 * Cleans post data by converting empty strings to null for optional fields
 */
function cleanPostData<
  T extends {
    excerpt?: string | null;
    featuredImage?: string | null;
    metaTitle?: string | null;
    metaDescription?: string | null;
    metaKeywords?: string | null;
    ogImage?: string | null;
    status: "draft" | "published";
    publishedAt?: Date | null;
  },
>(postData: T): T {
  return {
    ...postData,
    excerpt: cleanOptionalString(postData.excerpt),
    featuredImage: cleanOptionalString(postData.featuredImage),
    metaTitle: cleanOptionalString(postData.metaTitle),
    metaDescription: cleanOptionalString(postData.metaDescription),
    metaKeywords: cleanOptionalString(postData.metaKeywords),
    ogImage: cleanOptionalString(postData.ogImage),
    publishedAt:
      postData.status === "published" && !postData.publishedAt
        ? new Date()
        : postData.publishedAt,
  };
}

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

    // Validate category IDs exist
    const categoryValidation = await validateCategoryIds(categoryIds);
    if (!categoryValidation.success) {
      return categoryValidation;
    }

    // Validate tag IDs exist
    const tagValidation = await validateTagIds(tagIds);
    if (!tagValidation.success) {
      return tagValidation;
    }

    // Clean post data
    const cleanData = cleanPostData(postData);

    // Create post with categories and tags (only if arrays are not empty)
    const post = await prisma.post.create({
      data: {
        ...cleanData,
        authorId: session.user.id,
        ...(categoryIds.length > 0 && {
          categories: {
            create: categoryIds.map((categoryId) => ({
              categoryId,
            })),
          },
        }),
        ...(tagIds.length > 0 && {
          tags: {
            create: tagIds.map((tagId) => ({
              tagId,
            })),
          },
        }),
      },
      select: { id: true },
    });

    revalidatePath("/portal/cms/posts");
    revalidatePath("/blog");
    revalidatePath(`/blog/${postData.slug}`);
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
 * Validates post ownership and existence
 */
async function validatePostOwnership(
  postId: string,
  userId: string
): Promise<
  ActionResult<{ id: string; slug: string; publishedAt: Date | null }>
> {
  const existingPost = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, slug: true, authorId: true, publishedAt: true },
  });

  if (!existingPost) {
    return { success: false, error: "Post not found" };
  }

  if (existingPost.authorId !== userId) {
    return { success: false, error: "Unauthorized" };
  }

  return {
    success: true,
    data: {
      id: existingPost.id,
      slug: existingPost.slug,
      publishedAt: existingPost.publishedAt,
    },
  };
}

/**
 * Validates slug uniqueness if it has changed
 */
async function validateSlugUniqueness(
  newSlug: string,
  currentSlug: string
): Promise<ActionResult<void>> {
  if (newSlug === currentSlug) {
    return { success: true, data: undefined };
  }

  const slugExists = await prisma.post.findUnique({
    where: { slug: newSlug },
  });

  if (slugExists) {
    return { success: false, error: "Slug already exists" };
  }

  return { success: true, data: undefined };
}

/**
 * Cleans post data for update, preserving publishedAt if needed
 */
function cleanPostDataForUpdate<
  T extends {
    excerpt?: string | null;
    featuredImage?: string | null;
    metaTitle?: string | null;
    metaDescription?: string | null;
    metaKeywords?: string | null;
    ogImage?: string | null;
    status: "draft" | "published";
    publishedAt?: Date | null;
  },
>(postData: T, existingPublishedAt: Date | null): T {
  const cleaned = cleanPostData(postData);
  return {
    ...cleaned,
    publishedAt:
      postData.status === "published" && !postData.publishedAt
        ? existingPublishedAt || new Date()
        : postData.publishedAt,
  };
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
    const ownershipCheck = await validatePostOwnership(id, session.user.id);
    if (!ownershipCheck.success) {
      return ownershipCheck;
    }

    const existingPost = ownershipCheck.data;

    // Check slug uniqueness if changed
    const slugValidation = await validateSlugUniqueness(
      postData.slug,
      existingPost.slug
    );
    if (!slugValidation.success) {
      return slugValidation;
    }

    // Validate category IDs exist
    const categoryValidation = await validateCategoryIds(categoryIds);
    if (!categoryValidation.success) {
      return categoryValidation;
    }

    // Validate tag IDs exist
    const tagValidation = await validateTagIds(tagIds);
    if (!tagValidation.success) {
      return tagValidation;
    }

    // Clean post data
    const cleanData = cleanPostDataForUpdate(
      postData,
      existingPost.publishedAt
    );

    // Update post and relationships
    await prisma.$transaction([
      // Delete existing relationships
      prisma.postCategory.deleteMany({ where: { postId: id } }),
      prisma.postTag.deleteMany({ where: { postId: id } }),
      // Update post
      prisma.post.update({
        where: { id },
        data: {
          ...cleanData,
          ...(categoryIds.length > 0 && {
            categories: {
              create: categoryIds.map((categoryId) => ({
                categoryId,
              })),
            },
          }),
          ...(tagIds.length > 0 && {
            tags: {
              create: tagIds.map((tagId) => ({
                tagId,
              })),
            },
          }),
        },
      }),
    ]);

    revalidatePath("/portal/cms/posts");
    revalidatePath(`/portal/cms/posts/${id}/edit`);
    revalidatePath("/blog");
    revalidatePath(`/blog/${postData.slug}`);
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
