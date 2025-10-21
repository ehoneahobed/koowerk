"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { PasswordInput } from "@/components/ui/password-input"
import { Loader } from "@/components/loader"

import { resetPassword } from "@/lib/auth-client"
import {
  resetPasswordSchema,
  type ResetPasswordFormData,
} from "@/lib/validations/auth.schema"

type ResetPasswordFormProps = {
  searchParams: {
    token?: string
  }
}

export function ResetPasswordForm(props: ResetPasswordFormProps) {
  const { token } = props.searchParams
  const router = useRouter()
  const [isMutating, setIsMutating] = useState(false)

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  })

  async function onSubmit(data: ResetPasswordFormData) {
    if (!token) {
      toast.error("Invalid token")
      return
    }
    await resetPassword(
      { newPassword: data.newPassword, token },
      {
        onRequest: () => {
          setIsMutating(true)
        },
        onResponse: () => {
          setIsMutating(false)
        },
        onSuccess: () => {
          toast.success("Password reset successfully!")
          router.push("/auth/signin")
        },
        onError: ({ error }) => {
          console.log({ error })
          if ([400, 500].includes(error.status)) {
            toast.error("Something went wrong. Please try again.")
            return
          }

          toast.error(error.message)
        },
      }
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>New Password</FormLabel>
              <FormControl>
                <PasswordInput {...field} disabled={isMutating} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm Password</FormLabel>
              <FormControl>
                <PasswordInput {...field} disabled={isMutating} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isMutating}>
          {isMutating ? <Loader /> : "Reset Password"}
        </Button>
      </form>
    </Form>
  )
}
