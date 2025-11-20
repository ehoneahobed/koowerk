import { getPublicPosts } from "@/actions/blog/posts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function TopAuthors() {
  // Get recent posts to extract unique authors
  const { posts } = await getPublicPosts({ limit: 20 });

  // Extract unique authors from posts
  const authorMap = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      image: string | null;
      postCount: number;
    }
  >();

  for (const post of posts) {
    const authorId = post.author.id;
    const existingAuthor = authorMap.get(authorId);
    if (existingAuthor) {
      existingAuthor.postCount += 1;
    } else {
      authorMap.set(authorId, {
        ...post.author,
        postCount: 1,
      });
    }
  }

  const topAuthors = Array.from(authorMap.values())
    .sort((a, b) => b.postCount - a.postCount)
    .slice(0, 3);

  if (topAuthors.length === 0) {
    return null;
  }

  return (
    <Card className="hover-lift">
      <CardHeader>
        <CardTitle className="font-semibold text-lg tracking-tight">
          Top Authors
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {topAuthors.map((author) => {
          const initials = author.name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);

          return (
            <div
              className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50"
              key={author.id}
            >
              <Avatar className="h-12 w-12 border-2 border-border">
                {author.image && (
                  <AvatarImage alt={author.name} src={author.image} />
                )}
                <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-sm tracking-tight">
                  {author.name}
                </p>
                <p className="mt-0.5 text-muted-foreground text-xs">
                  {author.postCount} posts
                </p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
