import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import type { Post } from "@/generated/prisma";
import { PostMeta } from "./post-meta";
import { ReadingTime } from "./reading-time";

type PostWithRelations = Post & {
  author: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
  tags: Array<{
    tag: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
};

type PostCardProps = {
  post: PostWithRelations;
  featured?: boolean;
};

export function PostCard({ post, featured = false }: PostCardProps) {
  const postUrl = `/blog/${post.slug}` as Route;
  const firstCategory = post.categories[0]?.category;

  // Get short excerpt (first 100 characters or use excerpt if available)
  const getShortExcerpt = () => {
    if (post.excerpt) {
      return post.excerpt.length > 100
        ? `${post.excerpt.substring(0, 100)}...`
        : post.excerpt;
    }
    // Strip HTML and get first 100 characters from content
    const textContent = post.content.replace(/<[^>]*>/g, "").trim();
    return textContent.length > 100
      ? `${textContent.substring(0, 100)}...`
      : textContent;
  };

  const shortExcerpt = getShortExcerpt();

  // Image fallback - simple colored square with icon (similar to reference design)
  const ImageFallback = () => {
    // Use theme colors instead of hardcoded colors
    // Generate subtle variations using theme muted/background colors
    return (
      <div className="relative flex h-48 w-full items-center justify-center border-border border-b bg-muted/30">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <span className="text-xs opacity-70">No featured image</span>
        </div>
      </div>
    );
  };

  if (featured) {
    return (
      <Link className="block cursor-pointer" href={postUrl}>
        <Card className="group hover-lift flex h-full flex-col overflow-hidden hover:border-primary/30 hover:shadow-medium">
          {/* Image or Fallback */}
          {post.featuredImage && post.featuredImage.trim() !== "" ? (
            <div className="relative h-64 w-full overflow-hidden md:h-72">
              <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
              <Image
                alt={post.title}
                className="object-cover transition-transform duration-500 group-hover:scale-110"
                fill
                src={post.featuredImage}
              />
            </div>
          ) : (
            <div className="h-64 w-full overflow-hidden md:h-72">
              <ImageFallback />
            </div>
          )}

          <CardHeader>
            {firstCategory && (
              <div>
                <Link
                  href={`/blog/category/${firstCategory.slug}` as Route}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.stopPropagation();
                    }
                  }}
                >
                  <Badge
                    className="mb-2 w-fit bg-primary/10 text-primary transition-colors hover:bg-primary/20"
                    variant="secondary"
                  >
                    {firstCategory.name}
                  </Badge>
                </Link>
              </div>
            )}
            <h2 className="mb-2 line-clamp-2 font-bold text-xl tracking-tight transition-colors group-hover:text-primary md:text-2xl">
              {post.title}
            </h2>
            {shortExcerpt && (
              <p className="line-clamp-2 text-muted-foreground text-sm leading-relaxed">
                {shortExcerpt}
              </p>
            )}
          </CardHeader>

          <CardFooter className="mt-auto flex items-center justify-between border-border border-t pt-4">
            <PostMeta
              author={post.author}
              publishedAt={post.publishedAt || post.createdAt}
            />
            <ReadingTime content={post.content} />
          </CardFooter>
        </Card>
      </Link>
    );
  }

  return (
    <Link className="block cursor-pointer" href={postUrl}>
      <Card className="group hover-lift flex h-full flex-col overflow-hidden hover:border-primary/30 hover:shadow-medium">
        {/* Image or Fallback */}
        {post.featuredImage && post.featuredImage.trim() !== "" ? (
          <div className="relative h-48 w-full overflow-hidden">
            <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
            <Image
              alt={post.title}
              className="object-cover transition-transform duration-500 group-hover:scale-110"
              fill
              src={post.featuredImage}
            />
          </div>
        ) : (
          <ImageFallback />
        )}

        <CardHeader className="flex-1">
          {firstCategory && (
            <div>
              <Link
                href={`/blog/category/${firstCategory.slug}` as Route}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.stopPropagation();
                  }
                }}
              >
                <Badge
                  className="mb-2 w-fit bg-primary/10 text-primary transition-colors hover:bg-primary/20"
                  variant="secondary"
                >
                  {firstCategory.name}
                </Badge>
              </Link>
            </div>
          )}
          <h3 className="mb-2 line-clamp-2 font-semibold text-xl tracking-tight transition-colors group-hover:text-primary">
            {post.title}
          </h3>
          {shortExcerpt && (
            <p className="line-clamp-2 text-muted-foreground text-sm leading-relaxed">
              {shortExcerpt}
            </p>
          )}
        </CardHeader>

        <CardContent className="flex-1 space-y-3">
          <div className="flex flex-wrap gap-2">
            {post.tags.slice(0, 3).map(({ tag }) => (
              <Link
                href={`/blog/tag/${tag.slug}` as Route}
                key={tag.id}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.stopPropagation();
                  }
                }}
              >
                <Badge
                  className="border-border text-xs transition-colors hover:bg-primary hover:text-primary-foreground"
                  variant="outline"
                >
                  {tag.name}
                </Badge>
              </Link>
            ))}
          </div>
        </CardContent>

        <CardFooter className="mt-auto flex items-center justify-between border-border border-t pt-4">
          <PostMeta
            author={post.author}
            publishedAt={post.publishedAt || post.createdAt}
          />
          <ReadingTime content={post.content} />
        </CardFooter>
      </Card>
    </Link>
  );
}
