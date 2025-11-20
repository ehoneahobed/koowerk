import { TrendingUp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getPublicPosts } from "@/actions/blog/posts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function PopularPosts() {
  const { posts } = await getPublicPosts({ limit: 5 });

  if (posts.length === 0) {
    return null;
  }

  return (
    <Card className="hover-lift">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-semibold text-lg tracking-tight">
          <TrendingUp className="h-5 w-5 text-primary" />
          Popular Posts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {posts.slice(0, 5).map((post) => (
          <Link
            className="group flex gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50"
            href={`/blog/${post.slug}`}
            key={post.id}
          >
            {post.featuredImage && (
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border border-border">
                <Image
                  alt={post.title}
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  fill
                  src={post.featuredImage}
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h4 className="line-clamp-2 font-medium text-sm tracking-tight transition-colors group-hover:text-primary">
                {post.title}
              </h4>
              <p className="mt-1 text-muted-foreground text-xs">
                {new Date(
                  post.publishedAt || post.createdAt
                ).toLocaleDateString()}
              </p>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
