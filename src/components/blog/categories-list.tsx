import { Folder } from "lucide-react";
import Link from "next/link";
import { getPublicPosts } from "@/actions/blog/posts";
import { getCategories } from "@/actions/cms/categories";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function CategoriesList() {
  const categories = await getCategories();
  const { posts } = await getPublicPosts({ limit: 1000 });

  // Count posts per category
  const categoryCounts = new Map<string, number>();

  for (const post of posts) {
    for (const { category } of post.categories) {
      categoryCounts.set(
        category.id,
        (categoryCounts.get(category.id) || 0) + 1
      );
    }
  }

  if (categories.length === 0) {
    return null;
  }

  return (
    <Card className="hover-lift">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-semibold text-lg tracking-tight">
          <Folder className="h-5 w-5 text-primary" />
          Categories
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1">
          {categories.map((category) => {
            const count = categoryCounts.get(category.id) || 0;
            return (
              <li key={category.id}>
                <Link
                  className="flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors hover:bg-primary/10 hover:text-primary"
                  href={`/blog/category/${category.slug}`}
                >
                  <span className="font-medium">{category.name}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-muted-foreground text-xs">
                    {count.toString().padStart(2, "0")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
