"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Loader } from "@/components/loader";
import { Badge } from "@/components/ui/badge";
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
import { PasswordInput } from "@/components/ui/password-input";

import { getLastUsedLoginMethod, signIn } from "@/lib/auth-client";
import {
  type SignInFormData,
  signInSchema,
} from "@/lib/validations/auth.schema";

export function CredentialSignInForm({ callbackUrl }: { callbackUrl?: Route }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const [lastLoginMethod, setLastLoginMethod] = useState<string | null>(null);

  useEffect(() => {
    const method = getLastUsedLoginMethod();
    if (method) {
      setLastLoginMethod(method);
    }
  }, []);

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(data: SignInFormData) {
    await signIn.email(
      {
        email: data.email,
        password: data.password,
        callbackURL: callbackUrl || "/portal",
      },
      {
        onRequest: () => {
          setIsSubmitting(true);
        },
        onResponse: () => {
          setIsSubmitting(false);
        },
        onSuccess: () => {
          toast.success("Successfully signed in!");
          router.push(callbackUrl || "/portal");
        },
        onError: ({ error }) => {
          console.error("Failed to sign in", error);
          toast.error("Invalid email or password");
        },
      }
    );
  }

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  disabled={isSubmitting}
                  placeholder="name@example.com"
                  type="email"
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
                  className="ml-auto text-muted-foreground text-xs hover:text-primary hover:underline"
                  href="/auth/forgot-password"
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
          className="relative w-full"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? <Loader /> : "Sign In"}
          {lastLoginMethod === "email" && (
            <Badge className="-top-3 -right-3 absolute z-10" variant="outline">
              Last used
            </Badge>
          )}
        </Button>
      </form>
    </Form>
  );
}
