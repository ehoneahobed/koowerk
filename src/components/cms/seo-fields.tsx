"use client";

import type { Path, UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

type SEOFieldsData = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  ogImage?: string | null;
};

type SEOFieldsProps<T extends SEOFieldsData = SEOFieldsData> = {
  form: UseFormReturn<T>;
};

export function SEOFields<T extends SEOFieldsData = SEOFieldsData>({
  form,
}: SEOFieldsProps<T>) {
  return (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name={"metaTitle" as Path<T>}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Meta Title</FormLabel>
            <FormControl>
              <Input
                placeholder="SEO title (leave empty to use post title)"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormDescription>
              The title that appears in search engine results (50-60 characters
              recommended)
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name={"metaDescription" as Path<T>}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Meta Description</FormLabel>
            <FormControl>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="SEO description (150-160 characters recommended)"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormDescription>
              A brief description that appears in search engine results
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name={"metaKeywords" as Path<T>}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Meta Keywords</FormLabel>
            <FormControl>
              <Input
                placeholder="keyword1, keyword2, keyword3"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormDescription>
              Comma-separated keywords for SEO (optional)
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name={"ogImage" as Path<T>}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Open Graph Image</FormLabel>
            <FormControl>
              <Input
                placeholder="https://example.com/image.jpg"
                type="url"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormDescription>
              Image URL for social media sharing (1200x630px recommended)
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
