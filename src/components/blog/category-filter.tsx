"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type CategoryFilterProps = {
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
  }>;
};

export function CategoryFilter({ categories }: CategoryFilterProps) {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category");

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-sm uppercase tracking-wide">
        Categories
      </h3>
      <div className="flex flex-wrap gap-2">
        <Link href="/blog">
          <Badge
            className={cn(
              "cursor-pointer transition-all hover:scale-105",
              activeCategory === null && "shadow-sm hover:bg-primary/90"
            )}
            variant={activeCategory === null ? "default" : "outline"}
          >
            All
          </Badge>
        </Link>
        {categories.map((category) => (
          <Link href={`/blog/category/${category.slug}`} key={category.id}>
            <Badge
              className={cn(
                "cursor-pointer transition-all hover:scale-105",
                activeCategory === category.slug &&
                  "shadow-sm hover:bg-primary/90"
              )}
              variant={activeCategory === category.slug ? "default" : "outline"}
            >
              {category.name}
            </Badge>
          </Link>
        ))}
      </div>
    </div>
  );
}
