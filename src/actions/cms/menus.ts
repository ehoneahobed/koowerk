"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";
import {
  createMenuItemSchema,
  updateMenuItemSchema,
} from "@/lib/validations/cms.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Helper function to check for circular references in menu hierarchy
 */
async function checkCircularReference(
  itemId: string,
  parentId: string | null | undefined
): Promise<boolean> {
  if (!parentId) {
    return false;
  }

  if (itemId === parentId) {
    return true;
  }

  // Check if parentId is a descendant of itemId
  const descendants = await getAllDescendants(itemId);
  return descendants.includes(parentId);
}

/**
 * Get all descendant IDs of a menu item
 */
async function getAllDescendants(itemId: string): Promise<string[]> {
  const children = await prisma.menuItem.findMany({
    where: { parentId: itemId },
    select: { id: true },
  });

  const descendantIds: string[] = [];
  for (const child of children) {
    descendantIds.push(child.id);
    const childDescendants = await getAllDescendants(child.id);
    descendantIds.push(...childDescendants);
  }

  return descendantIds;
}

/**
 * Get all menu items with hierarchy
 */
export async function getMenuItems() {
  try {
    const items = await prisma.menuItem.findMany({
      where: { visible: true },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: {
        children: {
          where: { visible: true },
          orderBy: [{ order: "asc" }, { createdAt: "asc" }],
          include: {
            children: {
              where: { visible: true },
              orderBy: [{ order: "asc" }, { createdAt: "asc" }],
            },
          },
        },
      },
    });

    // Filter to only top-level items (no parent)
    return items.filter((item) => !item.parentId);
  } catch (error) {
    console.error("Error getting menu items:", error);
    return [];
  }
}

/**
 * Get all menu items (including hidden) for admin management
 */
export async function getAllMenuItems() {
  try {
    const items = await prisma.menuItem.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: {
        children: {
          orderBy: [{ order: "asc" }, { createdAt: "asc" }],
          include: {
            children: {
              orderBy: [{ order: "asc" }, { createdAt: "asc" }],
            },
          },
        },
      },
    });

    // Filter to only top-level items (no parent)
    return items.filter((item) => !item.parentId);
  } catch (error) {
    console.error("Error getting all menu items:", error);
    return [];
  }
}

/**
 * Get flat list of all menu items for parent selection
 */
export async function getMenuItemsFlat() {
  try {
    const items = await prisma.menuItem.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        label: true,
        parentId: true,
      },
    });

    return items;
  } catch (error) {
    console.error("Error getting flat menu items:", error);
    return [];
  }
}

/**
 * Get menu items by parent ID
 */
export async function getMenuItemsByParent(parentId?: string | null) {
  try {
    const items = await prisma.menuItem.findMany({
      where: { parentId: parentId || null },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: {
        children: {
          orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    return items;
  } catch (error) {
    console.error("Error getting menu items by parent:", error);
    return [];
  }
}

/**
 * Get a single menu item by ID
 */
export async function getMenuItem(id: string) {
  try {
    const item = await prisma.menuItem.findUnique({
      where: { id },
      include: {
        parent: true,
        children: {
          orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    return item;
  } catch (error) {
    console.error("Error getting menu item:", error);
    return null;
  }
}

/**
 * Create a new menu item
 */
export async function createMenuItem(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = createMenuItemSchema.parse(data);

    // Check for circular reference
    if (validated.parentId) {
      const hasCircularRef = await checkCircularReference(
        validated.parentId,
        validated.parentId
      );
      if (hasCircularRef) {
        return {
          success: false,
          error: "Cannot create circular reference in menu hierarchy",
        };
      }
    }

    // Auto-generate href for page, category, and blog types
    let href = validated.href;
    if (validated.type === "blog") {
      href = "/blog";
    } else if (validated.type === "page" && validated.href) {
      href = `/${validated.href}`;
    } else if (validated.type === "category" && validated.href) {
      href = `/blog/category/${validated.href}`;
    }

    const item = await prisma.menuItem.create({
      data: {
        ...validated,
        href,
        parentId: validated.parentId || undefined,
      } as Parameters<typeof prisma.menuItem.create>[0]["data"],
      select: { id: true },
    });

    revalidatePath("/portal/cms/menus");
    revalidatePath("/");
    revalidatePath("/blog");
    return { success: true, data: item };
  } catch (error) {
    console.error("Error creating menu item:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create menu item" };
  }
}

/**
 * Update an existing menu item
 */
export async function updateMenuItem(
  data: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const validated = updateMenuItemSchema.parse(data);
    const { id, ...itemData } = validated;

    // Check if item exists
    const existingItem = await prisma.menuItem.findUnique({
      where: { id },
    });

    if (!existingItem) {
      return { success: false, error: "Menu item not found" };
    }

    // Check for circular reference
    if (itemData.parentId && itemData.parentId !== existingItem.parentId) {
      const hasCircularRef = await checkCircularReference(
        id,
        itemData.parentId
      );
      if (hasCircularRef) {
        return {
          success: false,
          error: "Cannot create circular reference in menu hierarchy",
        };
      }
    }

    // Auto-generate href for page, category, and blog types
    let href = itemData.href;
    if (itemData.type === "blog") {
      href = "/blog";
    } else if (itemData.type === "page" && itemData.href) {
      href = `/${itemData.href}`;
    } else if (itemData.type === "category" && itemData.href) {
      href = `/blog/category/${itemData.href}`;
    }

    await prisma.menuItem.update({
      where: { id },
      data: {
        ...itemData,
        href,
        parentId: itemData.parentId || undefined,
      } as Parameters<typeof prisma.menuItem.update>[0]["data"],
    });

    revalidatePath("/portal/cms/menus");
    revalidatePath("/");
    revalidatePath("/blog");
    return { success: true, data: { id } };
  } catch (error) {
    console.error("Error updating menu item:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update menu item" };
  }
}

/**
 * Delete a menu item (cascades to children)
 */
export async function deleteMenuItem(id: string): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const item = await prisma.menuItem.findUnique({
      where: { id },
    });

    if (!item) {
      return { success: false, error: "Menu item not found" };
    }

    // Prisma will cascade delete children due to onDelete: Cascade
    await prisma.menuItem.delete({
      where: { id },
    });

    revalidatePath("/portal/cms/menus");
    revalidatePath("/");
    revalidatePath("/blog");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error deleting menu item:", error);
    return { success: false, error: "Failed to delete menu item" };
  }
}

/**
 * Reorder menu items
 */
export async function reorderMenuItems(
  items: Array<{ id: string; order: number; parentId?: string | null }>
): Promise<ActionResult<void>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    // Update all items in a transaction
    await prisma.$transaction(
      items.map((item) =>
        prisma.menuItem.update({
          where: { id: item.id },
          data: {
            order: item.order,
            parentId: item.parentId || null,
          },
        })
      )
    );

    revalidatePath("/portal/cms/menus");
    revalidatePath("/");
    revalidatePath("/blog");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Error reordering menu items:", error);
    return { success: false, error: "Failed to reorder menu items" };
  }
}

/**
 * Toggle menu item visibility
 */
export async function toggleMenuItemVisibility(
  id: string
): Promise<ActionResult<{ visible: boolean }>> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const item = await prisma.menuItem.findUnique({
      where: { id },
    });

    if (!item) {
      return { success: false, error: "Menu item not found" };
    }

    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        visible: !item.visible,
      },
      select: { visible: true },
    });

    revalidatePath("/portal/cms/menus");
    revalidatePath("/");
    revalidatePath("/blog");
    return { success: true, data: updated };
  } catch (error) {
    console.error("Error toggling menu item visibility:", error);
    return { success: false, error: "Failed to toggle menu item visibility" };
  }
}
