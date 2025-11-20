"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { createPost, updatePost } from "@/actions/cms/posts";
import { CategorySelect } from "@/components/cms/category-select";
import { RichTextEditor } from "@/components/cms/rich-text-editor";
import { SEOFields } from "@/components/cms/seo-fields";
import { TagSelect } from "@/components/cms/tag-select";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { postSchema, slugify } from "@/lib/validations/cms.schema";

type PostFormProps = {
  postId?: string;
  initialData?: {
    title: string;
    slug: string;
    content: string;
    excerpt?: string | null;
    featuredImage?: string | null;
    status: string;
    publishedAt?: Date | null;
    metaTitle?: string | null;
    metaDescription?: string | null;
    metaKeywords?: string | null;
    ogImage?: string | null;
    categoryIds?: string[];
    tagIds?: string[];
  };
};

export function PostForm({ postId, initialData }: PostFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const slugManuallyEdited = useRef(false);
  const previousTitleRef = useRef(initialData?.title || "");

  const form = useForm<z.input<typeof postSchema>>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: initialData?.title || "",
      slug: initialData?.slug || "",
      content: initialData?.content || "",
      excerpt: initialData?.excerpt || "",
      featuredImage: initialData?.featuredImage || "",
      status: (initialData?.status as "draft" | "published") || "draft",
      publishedAt: initialData?.publishedAt || null,
      metaTitle: initialData?.metaTitle || "",
      metaDescription: initialData?.metaDescription || "",
      metaKeywords: initialData?.metaKeywords || "",
      ogImage: initialData?.ogImage || "",
      categoryIds: initialData?.categoryIds || [],
      tagIds: initialData?.tagIds || [],
    },
  });

  const handleTitleChange = (title: string) => {
    if (!(postId || slugManuallyEdited.current)) {
      const newSlug = slugify(title);
      if (newSlug) {
        // Use requestAnimationFrame to ensure this runs after the title field updates
        requestAnimationFrame(() => {
          form.setValue("slug", newSlug, {
            shouldValidate: false,
            shouldDirty: true,
            shouldTouch: false,
          });
        });
      }
    }
    previousTitleRef.current = title;
  };

  const handleSlugChange = () => {
    // Mark slug as manually edited if user changes it
    slugManuallyEdited.current = true;
  };

  const onSubmit = async (data: z.input<typeof postSchema>) => {
    setIsSubmitting(true);
    try {
      const result = postId
        ? await updatePost({ ...data, id: postId })
        : await createPost(data);

      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ["posts"] });
        toast.success(
          postId ? "Post updated successfully" : "Post created successfully"
        );
        router.push("/portal/cms/posts");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950">
          <p className="text-green-900 text-sm dark:text-green-100">
            <strong>Posts</strong> are blog articles accessible at{" "}
            <code className="rounded bg-green-100 px-1 dark:bg-green-900">
              /blog/[slug]
            </code>
            . Posts are time-based content that can be organized with categories
            and tags, and appear in blog listings and feeds.
          </p>
        </div>
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input
                  placeholder="Post title"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleTitleChange(e.target.value);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Slug</FormLabel>
              <FormControl>
                <Input
                  placeholder="post-slug"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleSlugChange();
                  }}
                />
              </FormControl>
              <FormDescription>
                URL-friendly version of the title (auto-generated). Published
                posts are accessible at{" "}
                <code className="rounded bg-muted px-1">
                  /blog/{"{"}slug{"}"}
                </code>
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Content</FormLabel>
              <FormControl>
                <RichTextEditor
                  content={field.value}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="excerpt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Excerpt</FormLabel>
              <FormControl>
                <textarea
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Brief description of the post"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="featuredImage"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Featured Image URL</FormLabel>
              <FormControl>
                <Input
                  placeholder="https://example.com/image.jpg"
                  type="url"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <FormControl>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    {...field}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="publishedAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Published At</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    {...field}
                    onChange={(e) => {
                      field.onChange(
                        e.target.value ? new Date(e.target.value) : null
                      );
                    }}
                    value={(() => {
                      if (field.value instanceof Date) {
                        return field.value.toISOString().slice(0, 16);
                      }
                      if (
                        field.value &&
                        (typeof field.value === "string" ||
                          typeof field.value === "number")
                      ) {
                        return new Date(field.value as string | number)
                          .toISOString()
                          .slice(0, 16);
                      }
                      return "";
                    })()}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="categoryIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Categories</FormLabel>
              <FormControl>
                <CategorySelect
                  onChange={field.onChange}
                  value={field.value || []}
                />
              </FormControl>
              <FormDescription>
                Select one or more categories. Categories must be created first.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="tagIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tags</FormLabel>
              <FormControl>
                <TagSelect
                  onChange={field.onChange}
                  value={field.value || []}
                />
              </FormControl>
              <FormDescription>
                Select existing tags or create new ones by typing and selecting
                &quot;Create&quot;.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <SEOFields form={form} />
        <div className="flex gap-4">
          <Button disabled={isSubmitting} type="submit">
            {(() => {
              if (isSubmitting) {
                return "Saving...";
              }
              if (postId) {
                return "Update Post";
              }
              return "Create Post";
            })()}
          </Button>
          <Button onClick={() => router.back()} type="button" variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
