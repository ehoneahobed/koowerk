"use client"

import { useState } from "react"
import type { Route } from "next"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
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
import { PasswordInput } from "@/components/ui/password-input"
import { Loader } from "@/components/loader"

import { getLastUsedLoginMethod, signIn } from "@/lib/auth-client"
import {
  signInSchema,
  type SignInFormData,
} from "@/lib/validations/auth.schema"

export function CredentialSignInForm({ callbackUrl }: { callbackUrl?: Route }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()
  const lastLoginMethod = getLastUsedLoginMethod()

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  async function onSubmit(data: SignInFormData) {
    await signIn.email(
      {
        email: data.email,
        password: data.password,
        callbackURL: callbackUrl || "/portal",
      },
      {
        onRequest: () => {
          setIsSubmitting(true)
        },
        onResponse: () => {
          setIsSubmitting(false)
        },
        onSuccess: () => {
          toast.success("Successfully signed in!")
          router.push(callbackUrl || "/portal")
        },
        onError: ({ error }) => {
          console.error("Failed to sign in", error)
          toast.error("Invalid email or password")
        },
      }
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="email"
                  placeholder="name@example.com"
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center">
                <FormLabel>Password</FormLabel>
                <Link
                  href="/auth/forgot-password"
                  className="ml-auto text-xs text-red-500 hover:underline"
                >
                  Forgot your password?
                </Link>
              </div>
              <FormControl>
                <PasswordInput {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="relative w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? <Loader /> : "Sign In"}
          {lastLoginMethod === "email" && (
            <Badge className="absolute -top-3 -right-3 z-10" variant="outline">
              Last used
            </Badge>
          )}
        </Button>
      </form>
    </Form>
  )
}
