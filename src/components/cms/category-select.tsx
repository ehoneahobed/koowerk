"use client";

import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { useCategories } from "@/hooks/use-cms-queries";

type CategorySelectProps = {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  className?: string;
};

/**
 * Multi-select category component with search functionality
 * Only allows selection from existing categories
 */
export function CategorySelect({
  value,
  onChange,
  disabled = false,
  className,
}: CategorySelectProps) {
  const { data: categoriesData = [] } = useCategories();

  const options: ComboboxOption[] = categoriesData.map((category) => ({
    id: category.id,
    name: category.name,
  }));

  return (
    <Combobox
      className={className}
      disabled={disabled}
      emptyMessage="No categories found. Create categories first."
      onChange={onChange}
      options={options}
      placeholder="Select categories..."
      searchPlaceholder="Search categories..."
      value={value}
    />
  );
}
