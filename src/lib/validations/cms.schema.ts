import { z } from "zod";

// Helper function to generate slug from string
export function slugify(text: string): string {
  if (!text || typeof text !== "string") {
    return "";
  }

  return (
    text
      .toLowerCase()
      .trim()
      // Replace spaces and underscores with hyphens
      .replace(/[\s_]+/g, "-")
      // Remove all non-alphanumeric characters except hyphens
      .replace(/[^a-z0-9-]/g, "")
      // Replace multiple consecutive hyphens with a single hyphen
      .replace(/-+/g, "-")
      // Remove leading and trailing hyphens
      .replace(/^-+|-+$/g, "") ||
    // Ensure it's not empty
    ""
  );
}

// Post Schema
export const postSchema = z.object({
  title: z.string().min(1, { message: "Title is required." }),
  slug: z
    .string()
    .min(1, { message: "Slug is required." })
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "Slug must be lowercase alphanumeric with hyphens.",
    }),
  content: z.string().min(1, { message: "Content is required." }),
  excerpt: z.string().optional(),
  featuredImage: z.string().url().optional().or(z.literal("")),
  status: z.enum(["draft", "published"]),
  publishedAt: z.coerce.date().optional().nullable(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
  ogImage: z.url().optional().or(z.literal("")),
  categoryIds: z.array(z.string()),
  tagIds: z.array(z.string()),
});

export const createPostSchema = postSchema;
export const updatePostSchema = postSchema.extend({
  id: z.string().min(1),
});

// Page Schema
export const pageSchema = z.object({
  title: z.string().min(1, { message: "Title is required." }),
  slug: z
    .string()
    .min(1, { message: "Slug is required." })
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "Slug must be lowercase alphanumeric with hyphens.",
    }),
  content: z.string().min(1, { message: "Content is required." }),
  excerpt: z.string().optional(),
  featuredImage: z.url().optional().or(z.literal("")),
  status: z.enum(["draft", "published"]),
  publishedAt: z.coerce.date().optional().nullable(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
  ogImage: z.url().optional().or(z.literal("")),
});

export const createPageSchema = pageSchema;
export const updatePageSchema = pageSchema.extend({
  id: z.string().min(1),
});

// Category Schema
export const categorySchema = z.object({
  name: z.string().min(1, { message: "Name is required." }),
  slug: z
    .string()
    .min(1, { message: "Slug is required." })
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "Slug must be lowercase alphanumeric with hyphens.",
    }),
  description: z.string().optional(),
  parentId: z.string().optional().nullable(),
});

export const createCategorySchema = categorySchema;
export const updateCategorySchema = categorySchema.extend({
  id: z.string().min(1),
});

// Tag Schema
export const tagSchema = z.object({
  name: z.string().min(1, { message: "Name is required." }),
  slug: z
    .string()
    .min(1, { message: "Slug is required." })
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "Slug must be lowercase alphanumeric with hyphens.",
    }),
});

export const createTagSchema = tagSchema;
export const updateTagSchema = tagSchema.extend({
  id: z.string().min(1),
});

// Media Schema
export const mediaSchema = z.object({
  filename: z.string().min(1, { message: "Filename is required." }),
  url: z.url({ message: "Valid URL is required." }),
  mimeType: z.string().min(1, { message: "MIME type is required." }),
  size: z
    .number()
    .int()
    .positive({ message: "Size must be a positive integer." }),
  alt: z.string().optional(),
});

export const createMediaSchema = mediaSchema;

// Content Type Schema
export const contentTypeSchema = z.object({
  name: z
    .string()
    .min(1, { message: "Name is required." })
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "Name must be lowercase alphanumeric with hyphens.",
    }),
  displayName: z.string().min(1, { message: "Display name is required." }),
  description: z.string().optional(),
  fields: z.record(z.string(), z.unknown()),
  schema: z.record(z.string(), z.unknown()).optional(),
});

export const createContentTypeSchema = contentTypeSchema;
export const updateContentTypeSchema = contentTypeSchema.extend({
  id: z.string().min(1),
});

// Type exports
export type PostFormData = z.infer<typeof postSchema>;
export type CreatePostFormData = z.infer<typeof createPostSchema>;
export type UpdatePostFormData = z.infer<typeof updatePostSchema>;

export type PageFormData = z.infer<typeof pageSchema>;
export type CreatePageFormData = z.infer<typeof createPageSchema>;
export type UpdatePageFormData = z.infer<typeof updatePageSchema>;

export type CategoryFormData = z.infer<typeof categorySchema>;
export type CreateCategoryFormData = z.infer<typeof createCategorySchema>;
export type UpdateCategoryFormData = z.infer<typeof updateCategorySchema>;

export type TagFormData = z.infer<typeof tagSchema>;
export type CreateTagFormData = z.infer<typeof createTagSchema>;
export type UpdateTagFormData = z.infer<typeof updateTagSchema>;

export type MediaFormData = z.infer<typeof mediaSchema>;
export type CreateMediaFormData = z.infer<typeof createMediaSchema>;

export type ContentTypeFormData = z.infer<typeof contentTypeSchema>;
export type CreateContentTypeFormData = z.infer<typeof createContentTypeSchema>;
export type UpdateContentTypeFormData = z.infer<typeof updateContentTypeSchema>;

// Shared SEO fields type (used by both Post and Page)
export type SEOFieldsData = Pick<
  PostFormData | PageFormData,
  "metaTitle" | "metaDescription" | "metaKeywords" | "ogImage"
>;
