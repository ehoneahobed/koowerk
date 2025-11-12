"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { createPost, updatePost } from "@/actions/cms/posts";
import { RichTextEditor } from "@/components/cms/rich-text-editor";
import { SEOFields } from "@/components/cms/seo-fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useCategories, useTags } from "@/hooks/use-cms-queries";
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
  const { data: categoriesData = [] } = useCategories();
  const { data: tagsData = [] } = useTags();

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

  const categories = categoriesData.map((c) => ({ id: c.id, name: c.name }));
  const tags = tagsData.map((t) => ({ id: t.id, name: t.name }));

  const handleTitleChange = (title: string) => {
    if (!postId) {
      const currentSlug = form.getValues("slug");
      if (!currentSlug) {
        form.setValue("slug", slugify(title));
      }
    }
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
                <Input placeholder="post-slug" {...field} />
              </FormControl>
              <FormDescription>
                URL-friendly version of the title (auto-generated)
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
        <div className="space-y-4">
          <FormLabel>Categories</FormLabel>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((category) => (
              <FormField
                control={form.control}
                key={category.id}
                name="categoryIds"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value?.includes(category.id)}
                        onCheckedChange={(checked) =>
                          checked
                            ? field.onChange([...field.value, category.id])
                            : field.onChange(
                                field.value?.filter(
                                  (value) => value !== category.id
                                )
                              )
                        }
                      />
                    </FormControl>
                    <FormLabel className="font-normal">
                      {category.name}
                    </FormLabel>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <FormLabel>Tags</FormLabel>
          <div className="grid grid-cols-2 gap-2">
            {tags.map((tag) => (
              <FormField
                control={form.control}
                key={tag.id}
                name="tagIds"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value?.includes(tag.id)}
                        onCheckedChange={(checked) =>
                          checked
                            ? field.onChange([...field.value, tag.id])
                            : field.onChange(
                                field.value?.filter((value) => value !== tag.id)
                              )
                        }
                      />
                    </FormControl>
                    <FormLabel className="font-normal">{tag.name}</FormLabel>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>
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
