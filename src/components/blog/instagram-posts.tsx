import { Instagram } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function InstagramPosts() {
  // Placeholder for Instagram posts - 3x3 grid
  const posts = Array.from({ length: 9 }, (_, i) => i);

  return (
    <Card className="hover-lift">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-semibold text-lg tracking-tight">
          <Instagram className="h-5 w-5 text-primary" />
          Instagram Posts
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2">
          {posts.map((postIndex) => (
            <div
              className="flex aspect-square items-center justify-center rounded-lg border border-border bg-muted/50 transition-colors hover:border-primary/30 hover:bg-muted"
              key={`instagram-post-${postIndex}`}
            >
              <Instagram className="h-6 w-6 text-muted-foreground" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
