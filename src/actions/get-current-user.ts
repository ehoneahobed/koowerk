import { getSession } from "@/actions/get-session";
import type { User } from "@/generated/prisma";

import { prisma } from "@/lib/prisma";

/**
 * Get the current user
 * @returns The current user
 */
export async function getCurrentUser(): Promise<Omit<User, "password"> | null> {
  try {
    const session = await getSession();
    if (!session?.user) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: {
        id: session.user.id,
      },
    });

    if (!user) {
      return null;
    }

    // exclude password
    const { password: _password, ...userWithoutPassword } = user;

    return userWithoutPassword;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}
