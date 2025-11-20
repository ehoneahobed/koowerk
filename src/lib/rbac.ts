import { getSession } from "@/actions/get-session";
import type { User } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";

// biome-ignore lint/correctness/noUnusedVariables: Type may be used in future
type UserRole = "admin" | "user" | "pod_leader";

/**
 * Type for any object that might have a role property
 * This allows passing partial user objects from session data or full User objects
 */
type UserLike =
  | { role?: string | null; [key: string]: unknown }
  | User
  | null
  | undefined;

/**
 * Checks if a user has admin role
 * @param user - User object to check (can be partial user with role property)
 * @returns true if user is admin, false otherwise
 */
export function isAdmin(user: UserLike): boolean {
  return user?.role === "admin";
}

/**
 * Checks if a user has pod leader role (includes admins)
 * @param user - User object to check (can be partial user with role property)
 * @returns true if user is pod_leader or admin, false otherwise
 */
export function isPodLeader(user: UserLike): boolean {
  return user?.role === "pod_leader" || user?.role === "admin";
}

/**
 * Checks if a user is the owner of a pod
 * @param userId - User ID to check
 * @param podMembers - Array of pod members
 * @returns true if user is pod owner, false otherwise
 */
export function isPodOwner(
  userId: string,
  podMembers: Array<{ userId: string; role: string }>
): boolean {
  const member = podMembers.find((m) => m.userId === userId);
  return member?.role === "owner";
}

/**
 * Requires admin access, throws error if not admin
 * @throws Error if user is not admin
 */
export async function requireAdmin(): Promise<User> {
  const session = await getSession();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  if (!isAdmin(session.user)) {
    throw new Error("Forbidden: Admin access required");
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) {
    throw new Error("User not found");
  }
  return user;
}

/**
 * Requires authenticated user, throws error if not logged in
 * @throws Error if user is not authenticated
 */
export async function requireAuth(): Promise<User> {
  const session = await getSession();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) {
    throw new Error("User not found");
  }
  return user;
}

/**
 * Requires pod leader access (pod_leader or admin), throws error if not
 * @throws Error if user is not pod leader or admin
 */
export async function requirePodLeader(): Promise<User> {
  const session = await getSession();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  if (!isPodLeader(session.user)) {
    throw new Error("Forbidden: Pod leader access required");
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) {
    throw new Error("User not found");
  }
  return user;
}
