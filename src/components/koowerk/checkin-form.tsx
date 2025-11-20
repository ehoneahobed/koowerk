"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createCheckin } from "@/actions/koowerk/checkins";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import {
  type CreateCheckinFormValues,
  createCheckinSchema,
} from "@/lib/validations/koowerk.schema";

type CheckinFormProps = {
  podId: string;
  focusSessionId: string; // Now required - check-ins are session-based
  onSuccess?: () => void;
};

export function CheckinForm({
  podId,
  focusSessionId,
  onSuccess,
}: CheckinFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateCheckinFormValues>({
    resolver: zodResolver(createCheckinSchema),
    defaultValues: {
      podId,
      focusSessionId,
      message: "",
    },
  });

  async function onSubmit(data: CreateCheckinFormValues) {
    setIsSubmitting(true);
    try {
      const result = await createCheckin(data);
      if (result.success) {
        toast.success("Check-in posted!");
        form.reset();
        onSuccess?.();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to post check-in. Please try again.");
      console.error("Error creating check-in:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>What are you working on today? *</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Today I'm focusing on..."
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button className="w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Posting..." : "Post Check-in"}
        </Button>
      </form>
    </Form>
  );
}
