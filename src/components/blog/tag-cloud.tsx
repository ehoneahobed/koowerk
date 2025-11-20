import Link from "next/link";
import { Badge } from "@/components/ui/badge";

type TagCloudProps = {
  tags: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  title?: string;
  limit?: number;
};

export function TagCloud({
  tags,
  title = "Popular Tags",
  limit = 20,
}: TagCloudProps) {
  const displayTags = tags.slice(0, limit);

  if (displayTags.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-sm uppercase tracking-wide">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {displayTags.map((tag) => (
          <Link href={`/blog/tag/${tag.slug}`} key={tag.id}>
            <Badge
              className="cursor-pointer transition-all hover:scale-105 hover:bg-primary hover:text-primary-foreground hover:shadow-sm"
              variant="outline"
            >
              {tag.name}
            </Badge>
          </Link>
        ))}
      </div>
    </div>
  );
}
