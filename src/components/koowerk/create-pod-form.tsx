"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createPod } from "@/actions/koowerk/pods";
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
import {
  type CreatePodFormValues,
  createPodSchema,
} from "@/lib/validations/koowerk.schema";

export function CreatePodForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreatePodFormValues>({
    resolver: zodResolver(createPodSchema),
    defaultValues: {
      name: "",
      maxMembers: 6,
    },
  });

  async function onSubmit(data: CreatePodFormValues) {
    setIsSubmitting(true);
    try {
      const result = await createPod(data);
      if (result.success) {
        toast.success("Pod created successfully!");
        router.push(`/portal/pods/${result.data.id}`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to create pod. Please try again.");
      console.error("Error creating pod:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Pod Name *</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Indie Hackers Pod" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="maxMembers"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Max Members</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  max={20}
                  min={2}
                  onChange={(e) =>
                    field.onChange(Number.parseInt(e.target.value, 10))
                  }
                  type="number"
                />
              </FormControl>
              <p className="text-muted-foreground text-sm">
                Recommended: 3-6 members for best accountability
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button className="w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating..." : "Create Pod"}
        </Button>
      </form>
    </Form>
  );
}
