"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { createTag } from "@/actions/cms/tags";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { useTags } from "@/hooks/use-cms-queries";
import { slugify } from "@/lib/validations/cms.schema";

type TagSelectProps = {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  className?: string;
};

/**
 * Multi-select tag component with search and on-the-fly creation
 * Allows creating new tags during post creation
 */
export function TagSelect({
  value,
  onChange,
  disabled = false,
  className,
}: TagSelectProps) {
  const { data: tagsData = [] } = useTags();
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);

  const options: ComboboxOption[] = tagsData.map((tag) => ({
    id: tag.id,
    name: tag.name,
  }));

  const handleCreate = async (name: string): Promise<ComboboxOption | null> => {
    if (isCreating) {
      return null;
    }

    setIsCreating(true);
    try {
      const slug = slugify(name);
      if (!slug) {
        toast.error("Invalid tag name");
        return null;
      }

      const result = await createTag({
        name: name.trim(),
        slug,
      });

      if (result.success && result.data) {
        // Invalidate tags query to refetch
        await queryClient.invalidateQueries({ queryKey: ["tags"] });
        toast.success("Tag created successfully");
        return {
          id: result.data.id,
          name: name.trim(),
        };
      }
      toast.error("Failed to create tag");
      return null;
    } catch (error) {
      console.error("Error creating tag:", error);
      toast.error("An error occurred while creating the tag");
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Combobox
      allowCreate
      className={className}
      disabled={disabled}
      emptyMessage="No tags found. Type to create a new tag."
      onChange={onChange}
      onCreate={handleCreate}
      options={options}
      placeholder="Select or create tags..."
      searchPlaceholder="Search or create tags..."
      value={value}
    />
  );
}
