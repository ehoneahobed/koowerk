"use client"

import type { User } from "@/generated/prisma"
import { toast } from "sonner"

import { signIn } from "@/lib/auth-client"
import { getSession } from "@/lib/get-session"
import { prisma } from "@/lib/prisma"

/**
 * Get the current user
 * @returns The current user
 */
export async function getCurrentUser(): Promise<Omit<User, "password"> | null> {
  try {
    const session = await getSession()
    if (!session?.user) {
      return null
    }

    const user = await prisma.user.findUnique({
      where: {
        id: session.user.id,
        archivedAt: null,
      },
    })

    if (!user) {
      return null
    }

    // exclude password
    const { password: _password, ...userWithoutPassword } = user

    return userWithoutPassword
  } catch (error) {
    console.error("Error getting current user:", error)
    return null
  }
}

type Props = {
  provider: "google" | "github" | "magic-link"
  email?: string
  name?: string
  from?: string
}

export async function signInWithProvider({
  provider,
  email,
  from = "/portal",
  name,
}: Props) {
  if (provider === "magic-link") {
    if (!email) {
      throw new Error("Email is required for magic link sign in")
    }
    await signIn.magicLink({
      email,
      name,
      callbackURL: from,
    })

    return
  }

  await signIn.social({
    provider,
    callbackURL: from,
  })
}
