import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { Logo } from "@/components/logo"

import { getSession } from "@/lib/get-session"

import { ResetPasswordForm } from "./reset-password-form"

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Reset your password",
}

type Props = {
  searchParams: Promise<{
    token?: string
  }>
}

export default async function ResetPasswordPage(
  props: PageProps<"/auth/reset-password">
) {
  const { token } = await props.searchParams
  const session = await getSession()

  if (session) {
    redirect("/portal")
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <Logo className="mb-3" />
          <h3 className="text-lg font-semibold text-gray-800">
            Create new password
          </h3>
          <p className="mt-2 text-sm text-gray-600">
            Please enter your new password below.
          </p>
        </div>
        <div className="p-4">
          <ResetPasswordForm searchParams={{ token: token as string }} />
        </div>
      </div>
    </div>
  )
}
