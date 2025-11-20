"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { createPage, updatePage } from "@/actions/cms/pages";
import { RichTextEditor } from "@/components/cms/rich-text-editor";
import { SEOFields } from "@/components/cms/seo-fields";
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
import { pageSchema, slugify } from "@/lib/validations/cms.schema";

type PageFormProps = {
  pageId?: string;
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
  };
};

export function PageForm({ pageId, initialData }: PageFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const slugManuallyEdited = useRef(false);

  const form = useForm<z.input<typeof pageSchema>>({
    resolver: zodResolver(pageSchema),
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
    },
  });

  const handleTitleChange = (title: string) => {
    if (!(pageId || slugManuallyEdited.current)) {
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
  };

  const handleSlugChange = () => {
    // Mark slug as manually edited if user changes it
    slugManuallyEdited.current = true;
  };

  const onSubmit = async (data: z.input<typeof pageSchema>) => {
    setIsSubmitting(true);
    try {
      const result = pageId
        ? await updatePage({ ...data, id: pageId })
        : await createPage(data);

      if (result.success) {
        toast.success(
          pageId ? "Page updated successfully" : "Page created successfully"
        );
        router.push("/portal/cms/pages");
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
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
          <p className="text-blue-900 text-sm dark:text-blue-100">
            <strong>Pages</strong> are static content pages accessible at{" "}
            <code className="rounded bg-blue-100 px-1 dark:bg-blue-900">
              /[slug]
            </code>
            . Use pages for content like About, Contact, Terms of Service, or
            Privacy Policy. Pages are not part of the blog and don&apos;t have
            categories or tags.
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
                  placeholder="Page title"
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
                  placeholder="page-slug"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleSlugChange();
                  }}
                />
              </FormControl>
              <FormDescription>
                URL-friendly version of the title (auto-generated). Published
                pages are accessible at{" "}
                <code className="rounded bg-muted px-1">
                  /{"{"}slug{"}"}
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
                  placeholder="Brief description of the page"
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
                    onChange={(e) => {
                      field.onChange(
                        e.target.value ? new Date(e.target.value) : null
                      );
                    }}
                    type="datetime-local"
                    value={(() => {
                      if (field.value instanceof Date) {
                        return field.value.toISOString().slice(0, 16);
                      }
                      if (field.value) {
                        return new Date(field.value as string | number | Date)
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
        <SEOFields form={form} />
        <div className="flex gap-4">
          <Button disabled={isSubmitting} type="submit">
            {(() => {
              if (isSubmitting) {
                return "Saving...";
              }
              if (pageId) {
                return "Update Page";
              }
              return "Create Page";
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
