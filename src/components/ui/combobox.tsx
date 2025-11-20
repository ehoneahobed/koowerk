"use client";

import { Check, ChevronsUpDown, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type ComboboxOption = {
  id: string;
  name: string;
  value?: string;
};

type ComboboxProps = {
  options: ComboboxOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  allowCreate?: boolean;
  onCreate?: (name: string) => Promise<ComboboxOption | null>;
  disabled?: boolean;
  className?: string;
};

/**
 * Multi-select combobox component with search and optional create functionality
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder = "Select items...",
  searchPlaceholder = "Search...",
  emptyMessage = "No items found.",
  allowCreate = false,
  onCreate,
  disabled = false,
  className,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Get selected options
  const selectedOptions = useMemo(
    () => options.filter((option) => value.includes(option.id)),
    [options, value]
  );

  // Filter options based on search
  const filteredOptions = useMemo(() => {
    if (!search.trim()) {
      return options;
    }

    const searchLower = search.toLowerCase();
    return options.filter(
      (option) =>
        option.name.toLowerCase().includes(searchLower) &&
        !value.includes(option.id)
    );
  }, [options, search, value]);

  // Check if search term matches a new item to create
  const canCreate = useMemo(() => {
    if (!(allowCreate && onCreate && search.trim())) {
      return false;
    }
    // Check if search term doesn't match any existing option
    const searchLower = search.toLowerCase().trim();
    return !options.some((option) => option.name.toLowerCase() === searchLower);
  }, [allowCreate, onCreate, search, options]);

  const handleToggle = (optionId: string) => {
    if (value.includes(optionId)) {
      onChange(value.filter((id) => id !== optionId));
    } else {
      onChange([...value, optionId]);
    }
  };

  const handleRemove = (optionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter((id) => id !== optionId));
  };

  const handleCreate = useCallback(async () => {
    if (!(onCreate && search.trim()) || isCreating) {
      return;
    }

    setIsCreating(true);
    try {
      const newOption = await onCreate(search.trim());
      if (newOption) {
        onChange([...value, newOption.id]);
        setSearch("");
      }
    } catch (error) {
      console.error("Error creating item:", error);
    } finally {
      setIsCreating(false);
    }
  }, [onCreate, search, value, onChange, isCreating]);

  // Reset search when popover closes
  useEffect(() => {
    if (!open) {
      setSearch("");
    }
  }, [open]);

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          className={cn(
            "h-auto min-h-9 w-full justify-between text-left font-normal",
            !value.length && "text-muted-foreground",
            className
          )}
          disabled={disabled}
          type="button"
          variant="outline"
        >
          <div className="flex flex-1 flex-wrap gap-1 overflow-hidden">
            {selectedOptions.length > 0 ? (
              selectedOptions.map((option) => (
                <Badge className="mr-1" key={option.id} variant="secondary">
                  {option.name}
                  <button
                    className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    onClick={(e) => handleRemove(option.id, e)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleRemove(
                          option.id,
                          e as unknown as React.MouseEvent
                        );
                      }
                    }}
                    type="button"
                  >
                    <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                    <span className="sr-only">Remove {option.name}</span>
                  </button>
                </Badge>
              ))
            ) : (
              <span>{placeholder}</span>
            )}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] p-0"
      >
        <div className="flex flex-col">
          <div className="border-b p-2">
            <Input
              className="h-9"
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              value={search}
            />
          </div>
          <div className="max-h-[300px] overflow-auto p-1">
            {filteredOptions.length > 0 || canCreate ? (
              <>
                {filteredOptions.map((option) => (
                  <button
                    className={cn(
                      "relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
                      value.includes(option.id) && "bg-accent"
                    )}
                    key={option.id}
                    onClick={() => handleToggle(option.id)}
                    type="button"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value.includes(option.id) ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {option.name}
                  </button>
                ))}
                {canCreate && (
                  <button
                    className="relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                    disabled={isCreating}
                    onClick={handleCreate}
                    type="button"
                  >
                    {isCreating ? (
                      <span className="text-muted-foreground">Creating...</span>
                    ) : (
                      <span className="text-muted-foreground">
                        Create &quot;{search.trim()}&quot;
                      </span>
                    )}
                  </button>
                )}
              </>
            ) : (
              <div className="px-2 py-6 text-center text-muted-foreground text-sm">
                {emptyMessage}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
