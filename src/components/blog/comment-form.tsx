"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { createComment } from "@/actions/blog/comments";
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
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

const commentSchema = z.object({
  content: z
    .string()
    .min(1, "Comment cannot be empty")
    .max(5000, "Comment is too long"),
  authorName: z.string().min(1, "Name is required").max(100).optional(),
  authorEmail: z.string().email("Invalid email address").optional(),
});

type CommentFormData = z.infer<typeof commentSchema>;

type CommentFormProps = {
  postId: string;
  parentId?: string;
  onSuccess?: () => void;
  className?: string;
};

export function CommentForm({
  postId,
  parentId,
  onSuccess,
  className,
}: CommentFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;

  const form = useForm<CommentFormData>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      content: "",
      authorName: session?.user?.name ?? "",
      authorEmail: session?.user?.email ?? "",
    },
  });

  async function onSubmit(data: CommentFormData) {
    setIsSubmitting(true);
    try {
      const result = await createComment({
        postId,
        content: data.content,
        authorName: isAuthenticated
          ? session.user.name
          : (data.authorName ?? ""),
        authorEmail: isAuthenticated ? session.user.email : data.authorEmail,
        parentId,
      });

      if (result.success) {
        toast.success(
          parentId
            ? "Reply submitted for moderation"
            : "Comment submitted for moderation"
        );
        form.reset();
        onSuccess?.();
      } else {
        toast.error(result.error ?? "Failed to submit comment");
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
      toast.error("An error occurred while submitting your comment");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form
        className={cn("space-y-4", className)}
        onSubmit={form.handleSubmit(onSubmit)}
      >
        {!isAuthenticated && (
          <>
            <FormField
              control={form.control}
              name="authorName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled={isSubmitting}
                      placeholder="Your name"
                      required
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="authorEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled={isSubmitting}
                      placeholder="your.email@example.com"
                      required
                      type="email"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{parentId ? "Reply" : "Comment"}</FormLabel>
              <FormControl>
                <textarea
                  {...field}
                  className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={isSubmitting}
                  placeholder={
                    parentId ? "Write your reply..." : "Write your comment..."
                  }
                  rows={4}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting && <Loader className="mr-2" />}
          {parentId ? "Post Reply" : "Post Comment"}
        </Button>
        {!isAuthenticated && (
          <p className="text-muted-foreground text-xs">
            Your comment will be reviewed before it appears.
          </p>
        )}
      </form>
    </Form>
  );
}
