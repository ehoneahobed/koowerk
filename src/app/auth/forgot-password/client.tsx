"use client"

import { useState } from "react"
import Link from "next/link"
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
import { Input } from "@/components/ui/input"
import { Loader } from "@/components/loader"

import { requestPasswordReset } from "@/lib/auth-client"
import {
  forgotPasswordSchema,
  type ForgotPasswordFormData,
} from "@/lib/validations/auth.schema"

export function ForgotPasswordForm() {
  const [isSuccess, setIsSuccess] = useState(false)
  const [isMutating, setIsMutating] = useState(false)

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })

  async function onSubmit(values: ForgotPasswordFormData) {
    // Normalize email to lowercase for case-insensitive comparison
    const normalizedEmail = values.email.trim().toLowerCase()

    await requestPasswordReset(
      {
        email: normalizedEmail,
        redirectTo: "/auth/reset-password",
      },
      {
        onRequest: () => {
          setIsMutating(true)
        },
        onResponse: () => {
          setIsMutating(false)
        },
        onSuccess: () => {
          setIsSuccess(true)
          toast.success(
            "If an account with that email exists, a password reset link has been sent."
          )
        },
        onError: ({ error }) => {
          if (error.status === 500) {
            toast.error("Something went wrong. Please try again.")
            return
          }

          toast.error(error.message)
        },
      }
    )
  }

  if (isSuccess) {
    return (
      <div className="space-y-6 text-center">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-green-600">
            Check your email
          </h3>
          <p className="text-sm text-gray-600">
            We&apos;ve sent a password reset link to {form.getValues("email")}
          </p>
          <p className="text-xs text-gray-500">
            The link will expire in 1 hour for security reasons.
          </p>
        </div>
        <div className="space-y-4">
          <Button
            onClick={() => {
              setIsSuccess(false)
              form.reset()
            }}
            variant="outline"
            className="w-full"
          >
            Send another reset link
          </Button>
          <Button variant="link">
            <Link href="/auth/signin">Back to login</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email address</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  {...field}
                  disabled={isMutating}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          className="w-full cursor-pointer"
          disabled={isMutating}
        >
          {isMutating ? <Loader /> : "Send reset link"}
        </Button>
        <div className="text-center">
          <Button variant="link">
            <Link href="/auth/signin">Back to login</Link>
          </Button>
        </div>
      </form>
    </Form>
  )
}
