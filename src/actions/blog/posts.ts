"use server";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";

/**
 * Get a single published post by slug with all relations
 */
export async function getPublicPost(slug: string) {
  try {
    const post = await prisma.post.findUnique({
      where: {
        slug,
        status: "published",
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
    console.error("Error getting public post:", error);
    return null;
  }
}

/**
 * Get published posts with pagination and filters
 */
export async function getPublicPosts(options?: {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  tagId?: string;
}) {
  try {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = {
      status: "published",
    };

    if (options?.search) {
      where.OR = [
        { title: { contains: options.search, mode: "insensitive" } },
        { excerpt: { contains: options.search, mode: "insensitive" } },
        { content: { contains: options.search, mode: "insensitive" } },
      ];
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
        orderBy: { publishedAt: "desc" },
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
    console.error("Error getting public posts:", error);
    return {
      posts: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    };
  }
}

/**
 * Get posts by category slug
 */
export async function getPostsByCategory(
  categorySlug: string,
  page = 1,
  limit = 10
) {
  try {
    const category = await prisma.category.findUnique({
      where: { slug: categorySlug },
    });

    if (!category) {
      return {
        posts: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
        category: null,
      };
    }

    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: {
          status: "published",
          categories: {
            some: {
              categoryId: category.id,
            },
          },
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
        orderBy: { publishedAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.post.count({
        where: {
          status: "published",
          categories: {
            some: {
              categoryId: category.id,
            },
          },
        },
      }),
    ]);

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      category,
    };
  } catch (error) {
    console.error("Error getting posts by category:", error);
    return {
      posts: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      category: null,
    };
  }
}

/**
 * Get posts by tag slug
 */
export async function getPostsByTag(tagSlug: string, page = 1, limit = 10) {
  try {
    const tag = await prisma.tag.findUnique({
      where: { slug: tagSlug },
    });

    if (!tag) {
      return {
        posts: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
        tag: null,
      };
    }

    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: {
          status: "published",
          tags: {
            some: {
              tagId: tag.id,
            },
          },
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
        orderBy: { publishedAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.post.count({
        where: {
          status: "published",
          tags: {
            some: {
              tagId: tag.id,
            },
          },
        },
      }),
    ]);

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      tag,
    };
  } catch (error) {
    console.error("Error getting posts by tag:", error);
    return {
      posts: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      tag: null,
    };
  }
}

/**
 * Search posts by query
 */
export async function searchPosts(query: string, page = 1, limit = 10) {
  try {
    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = {
      status: "published",
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { excerpt: { contains: query, mode: "insensitive" } },
        { content: { contains: query, mode: "insensitive" } },
      ],
    };

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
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
        orderBy: { publishedAt: "desc" },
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
    console.error("Error searching posts:", error);
    return {
      posts: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    };
  }
}

/**
 * Get related posts based on categories and tags
 */
export async function getRelatedPosts(postId: string, limit = 4) {
  try {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        categories: true,
        tags: true,
      },
    });

    if (!post) {
      return [];
    }

    const categoryIds = post.categories.map((pc) => pc.categoryId);
    const tagIds = post.tags.map((pt) => pt.tagId);

    const relatedPosts = await prisma.post.findMany({
      where: {
        status: "published",
        id: { not: postId },
        OR: [
          { categories: { some: { categoryId: { in: categoryIds } } } },
          { tags: { some: { tagId: { in: tagIds } } } },
        ],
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
      orderBy: { publishedAt: "desc" },
      take: limit,
    });

    return relatedPosts;
  } catch (error) {
    console.error("Error getting related posts:", error);
    return [];
  }
}

/**
 * Get a published CMS page by slug
 */
export async function getPublicPage(slug: string) {
  try {
    const page = await prisma.page.findUnique({
      where: {
        slug,
        status: "published",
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
    });

    return page;
  } catch (error) {
    console.error("Error getting public page:", error);
    return null;
  }
}
