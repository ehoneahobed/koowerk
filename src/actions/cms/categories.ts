"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";
import {
  createCategorySchema,
  updateCategorySchema,
} from "@/lib/validations/cms.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Create a new category
 */
export async function createCategory(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = createCategorySchema.parse(data);

    // Ensure slug is unique
    const existingCategory = await prisma.category.findUnique({
      where: { slug: validated.slug },
    });

    if (existingCategory) {
      return { success: false, error: "Slug already exists" };
    }

    // Validate parent exists if provided
    if (validated.parentId) {
      const parent = await prisma.category.findUnique({
        where: { id: validated.parentId },
      });

      if (!parent) {
        return { success: false, error: "Parent category not found" };
      }
    }

    const category = await prisma.category.create({
      data: validated,
      select: { id: true },
    });

    revalidatePath("/portal/cms/categories");
    return { success: true, data: category };
  } catch (error) {
    console.error("Error creating category:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create category" };
  }
}

/**
 * Update an existing category
 */
export async function updateCategory(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = updateCategorySchema.parse(data);
    const { id, ...categoryData } = validated;

    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return { success: false, error: "Category not found" };
    }

    // Check slug uniqueness if changed
    if (categoryData.slug !== existingCategory.slug) {
      const slugExists = await prisma.category.findUnique({
        where: { slug: categoryData.slug },
      });

      if (slugExists) {
        return { success: false, error: "Slug already exists" };
      }
    }

    // Prevent circular parent references
    if (categoryData.parentId === id) {
      return { success: false, error: "Category cannot be its own parent" };
    }

    // Validate parent exists if provided
    if (categoryData.parentId) {
      const parent = await prisma.category.findUnique({
        where: { id: categoryData.parentId },
      });

      if (!parent) {
        return { success: false, error: "Parent category not found" };
      }
    }

    await prisma.category.update({
      where: { id },
      data: categoryData,
    });

    revalidatePath("/portal/cms/categories");
    return { success: true, data: { id } };
  } catch (error) {
    console.error("Error updating category:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update category" };
  }
}

/**
 * Delete a category
 */
export async function deleteCategory(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        children: true,
        posts: true,
      },
    });

    if (!category) {
      return { success: false, error: "Category not found" };
    }

    // Prevent deletion if category has children
    if (category.children.length > 0) {
      return {
        success: false,
        error: "Cannot delete category with child categories",
      };
    }

    // Prevent deletion if category has posts
    if (category.posts.length > 0) {
      return {
        success: false,
        error: "Cannot delete category with associated posts",
      };
    }

    await prisma.category.delete({
      where: { id },
    });

    revalidatePath("/portal/cms/categories");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting category:", error);
    return { success: false, error: "Failed to delete category" };
  }
}

/**
 * Get a single category by ID
 */
export async function getCategory(id: string) {
  try {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        posts: {
          include: {
            post: true,
          },
        },
      },
    });

    return category;
  } catch (error) {
    console.error("Error getting category:", error);
    return null;
  }
}

/**
 * Get all categories
 */
export async function getCategories() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        parent: true,
        children: true,
        _count: {
          select: {
            posts: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return categories;
  } catch (error) {
    console.error("Error getting categories:", error);
    return [];
  }
}
