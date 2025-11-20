"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";

export async function getSiteSettings() {
  try {
    const settings = await prisma.siteSettings.findFirst();
    return settings;
  } catch (error) {
    console.error("Failed to fetch site settings:", error);
    return null;
  }
}

export async function updateSiteSettings(data: {
  brandColorPrimary: string;
  brandColorSecondary: string;
  brandColorAccent?: string;
  brandColorDestructive?: string;
  brandColorMuted?: string;
  brandColorBorder?: string;
  brandColorPrimaryDark?: string;
  brandColorSecondaryDark?: string;
  brandColorAccentDark?: string;
  brandColorDestructiveDark?: string;
  brandColorMutedDark?: string;
  brandColorBorderDark?: string;
}) {
  try {
    await requireAdmin();
    const existing = await prisma.siteSettings.findFirst();

    if (existing) {
      await prisma.siteSettings.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await prisma.siteSettings.create({
        data,
      });
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to update site settings:", error);
    return { success: false };
  }
}
