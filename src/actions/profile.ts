"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";
import { saltAndHash, verifyPassword } from "@/lib/server-utils";
import {
  type ChangePasswordFormValues,
  changePasswordSchema,
  type ProfileUpdateFormValues,
  profileUpdateSchema,
} from "@/lib/validations/settings.schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Updates the user's profile information
 * @param data - Profile data to update
 * @returns Success or error result
 */
export async function updateProfile(
  data: ProfileUpdateFormValues
): Promise<ActionResult<{ message: string }>> {
  try {
    // Validate session
    const session = await getSession();
    if (!session?.user?.id) {
      return { success: false, error: "Unauthorized" };
    }

    // Validate input
    const validatedData = profileUpdateSchema.parse(data);

    // Parse birthDate if provided
    const birthDate = validatedData.birthDate
      ? new Date(validatedData.birthDate)
      : null;

    // Update user profile
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: validatedData.name,
        timezone: validatedData.timezone,
        birthDate,
        phoneNumber: validatedData.phoneNumber || null,
        province: validatedData.province || null,
        city: validatedData.city || null,
        address: validatedData.address || null,
      },
    });

    // Revalidate the profile page
    revalidatePath("/portal/settings/profile");

    return { success: true, data: { message: "Profile updated successfully" } };
  } catch (error) {
    console.error("Error updating profile:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to update profile" };
  }
}

/**
 * Changes the user's password
 * @param data - Password change data (current password, new password, confirm password)
 * @returns Success or error result
 */
export async function changeUserPassword(
  data: ChangePasswordFormValues
): Promise<ActionResult<{ message: string }>> {
  try {
    // Validate session
    const session = await getSession();
    if (!session?.user?.id) {
      return { success: false, error: "Unauthorized" };
    }

    // Validate input
    const validatedData = changePasswordSchema.parse(data);

    // Get user's account with password (email-password accounts)
    const account = await prisma.account.findFirst({
      where: {
        userId: session.user.id,
        password: { not: null },
      },
    });

    if (!account?.password) {
      return {
        success: false,
        error: "Password account not found. Cannot change password.",
      };
    }

    // Verify current password
    const isPasswordValid = await verifyPassword({
      password: validatedData.currentPassword,
      hash: account.password,
    });

    if (!isPasswordValid) {
      return { success: false, error: "Current password is incorrect" };
    }

    // Hash new password
    const hashedPassword = await saltAndHash(validatedData.newPassword);

    // Update password
    await prisma.account.update({
      where: { id: account.id },
      data: { password: hashedPassword },
    });

    return {
      success: true,
      data: { message: "Password changed successfully" },
    };
  } catch (error) {
    console.error("Error changing password:", error);
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to change password" };
  }
}
