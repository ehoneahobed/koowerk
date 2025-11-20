"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createTag, updateTag } from "@/actions/cms/tags";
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
import type { TagFormData } from "@/lib/validations/cms.schema";
import { slugify, tagSchema } from "@/lib/validations/cms.schema";

type TagFormProps = {
  tagId?: string;
  initialData?: {
    name: string;
    slug: string;
  };
};

export function TagForm({ tagId, initialData }: TagFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const slugManuallyEdited = useRef(false);

  const form = useForm<TagFormData>({
    resolver: zodResolver(tagSchema),
    defaultValues: {
      name: initialData?.name || "",
      slug: initialData?.slug || "",
    },
  });

  const handleNameChange = (name: string) => {
    if (tagId || slugManuallyEdited.current) {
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

  const onSubmit = async (data: TagFormData) => {
    setIsSubmitting(true);
    try {
      const result = tagId
        ? await updateTag({ ...data, id: tagId })
        : await createTag(data);

      if (result.success) {
        toast.success(
          tagId ? "Tag updated successfully" : "Tag created successfully"
        );
        router.push("/portal/cms/tags");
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
                  placeholder="Tag name"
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
                  placeholder="tag-slug"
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
        <div className="flex gap-4">
          <Button disabled={isSubmitting} type="submit">
            {(() => {
              if (isSubmitting) {
                return "Saving...";
              }
              if (tagId) {
                return "Update Tag";
              }
              return "Create Tag";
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
