"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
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
import { PasswordInput } from "@/components/ui/password-input";

import { resetPassword } from "@/lib/auth-client";
import {
  type ResetPasswordFormData,
  resetPasswordSchema,
} from "@/lib/validations/auth.schema";

type ResetPasswordFormProps = {
  searchParams: {
    token?: string;
  };
};

export function ResetPasswordForm(props: ResetPasswordFormProps) {
  const { token } = props.searchParams;
  const router = useRouter();
  const [isMutating, setIsMutating] = useState(false);

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(data: ResetPasswordFormData) {
    if (!token) {
      toast.error("Invalid token");
      return;
    }
    await resetPassword(
      { newPassword: data.newPassword, token },
      {
        onRequest: () => {
          setIsMutating(true);
        },
        onResponse: () => {
          setIsMutating(false);
        },
        onSuccess: () => {
          toast.success("Password reset successfully!");
          router.push("/auth/signin");
        },
        onError: ({ error }) => {
          console.log({ error });
          if ([400, 500].includes(error.status)) {
            toast.error("Something went wrong. Please try again.");
            return;
          }

          toast.error(error.message);
        },
      }
    );
  }

  return (
    <Form {...form}>
      <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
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
        <Button className="w-full" disabled={isMutating} type="submit">
          {isMutating ? <Loader /> : "Reset Password"}
        </Button>
      </form>
    </Form>
  );
}
