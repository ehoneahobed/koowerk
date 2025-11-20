import type { Post } from "@/generated/prisma";
import { PostCard } from "./post-card";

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

type RelatedPostsProps = {
  posts: PostWithRelations[];
  title?: string;
};

export function RelatedPosts({
  posts,
  title = "Related Posts",
}: RelatedPostsProps) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-2xl">{title}</h2>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </div>
  );
}
