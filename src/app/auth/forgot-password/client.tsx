"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Loader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import { requestPasswordReset } from "@/lib/auth-client";
import {
  type ForgotPasswordFormData,
  forgotPasswordSchema,
} from "@/lib/validations/auth.schema";

export function ForgotPasswordForm() {
  const [isSuccess, setIsSuccess] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordFormData) {
    // Normalize email to lowercase for case-insensitive comparison
    const normalizedEmail = values.email.trim().toLowerCase();

    await requestPasswordReset(
      {
        email: normalizedEmail,
        redirectTo: "/auth/reset-password",
      },
      {
        onRequest: () => {
          setIsMutating(true);
        },
        onResponse: () => {
          setIsMutating(false);
        },
        onSuccess: () => {
          setIsSuccess(true);
          toast.success(
            "If an account with that email exists, a password reset link has been sent."
          );
        },
        onError: ({ error }) => {
          if (error.status === 500) {
            toast.error("Something went wrong. Please try again.");
            return;
          }

          toast.error(error.message);
        },
      }
    );
  }

  if (isSuccess) {
    return (
      <div className="space-y-6 text-center">
        <div className="space-y-2">
          <h3 className="font-semibold text-green-600 text-lg">
            Check your email
          </h3>
          <p className="text-gray-600 text-sm">
            We&apos;ve sent a password reset link to {form.getValues("email")}
          </p>
          <p className="text-gray-500 text-xs">
            The link will expire in 1 hour for security reasons.
          </p>
        </div>
        <div className="space-y-4">
          <Button
            className="w-full"
            onClick={() => {
              setIsSuccess(false);
              form.reset();
            }}
            variant="outline"
          >
            Send another reset link
          </Button>
          <Button variant="link">
            <Link href="/auth/signin">Back to login</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email address</FormLabel>
              <FormControl>
                <Input
                  autoComplete="email"
                  placeholder="name@example.com"
                  type="email"
                  {...field}
                  disabled={isMutating}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          className="w-full cursor-pointer"
          disabled={isMutating}
          type="submit"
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
  );
}
