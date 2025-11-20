"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createCategory, updateCategory } from "@/actions/cms/categories";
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
import { useCategories } from "@/hooks/use-cms-queries";
import type { CategoryFormData } from "@/lib/validations/cms.schema";
import { categorySchema, slugify } from "@/lib/validations/cms.schema";

type CategoryFormProps = {
  categoryId?: string;
  initialData?: {
    name: string;
    slug: string;
    description?: string | null;
    parentId?: string | null;
  };
};

export function CategoryForm({ categoryId, initialData }: CategoryFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: categoriesData = [] } = useCategories();
  const slugManuallyEdited = useRef(false);

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialData?.name || "",
      slug: initialData?.slug || "",
      description: initialData?.description || "",
      parentId: initialData?.parentId || null,
    },
  });

  // Filter out current category from parent options
  const categories =
    categoryId && categoriesData.length > 0
      ? categoriesData.filter((c) => c.id !== categoryId)
      : categoriesData;

  const handleNameChange = (name: string) => {
    if (categoryId || slugManuallyEdited.current) {
      return;
    }
    const newSlug = slugify(name);
    if (newSlug) {
      // Use requestAnimationFrame to ensure this runs after the name field updates
      requestAnimationFrame(() => {
        form.setValue("slug", newSlug, {
          shouldValidate: false,
          shouldDirty: true,
          shouldTouch: false,
        });
      });
    }
  };

  const handleSlugChange = () => {
    // Mark slug as manually edited if user changes it
    slugManuallyEdited.current = true;
  };

  const onSubmit = async (data: CategoryFormData) => {
    setIsSubmitting(true);
    try {
      const result = categoryId
        ? await updateCategory({ ...data, id: categoryId })
        : await createCategory(data);

      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ["categories"] });
        toast.success(
          categoryId
            ? "Category updated successfully"
            : "Category created successfully"
        );
        router.push("/portal/cms/categories");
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
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input
                  placeholder="Category name"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleNameChange(e.target.value);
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
                  placeholder="category-slug"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleSlugChange();
                  }}
                />
              </FormControl>
              <FormDescription>
                URL-friendly version of the name (auto-generated)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <textarea
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Category description"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="parentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Parent Category</FormLabel>
              <FormControl>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e.target.value || null);
                  }}
                  value={field.value || ""}
                >
                  <option value="">None</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormDescription>
                Optional: Select a parent category to create a hierarchy
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-4">
          <Button disabled={isSubmitting} type="submit">
            {(() => {
              if (isSubmitting) {
                return "Saving...";
              }
              if (categoryId) {
                return "Update Category";
              }
              return "Create Category";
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
