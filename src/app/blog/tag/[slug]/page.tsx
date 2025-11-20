import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostsByTag } from "@/actions/blog/posts";
import { BlogHeader } from "@/components/blog/blog-header";
import { PostCard } from "@/components/blog/post-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { parseNumber } from "@/lib/utils";

type TagPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata(props: TagPageProps): Promise<Metadata> {
  const params = await props.params;
  const data = await getPostsByTag(params.slug, 1, 1);

  if (!data.tag) {
    return {
      title: "Tag Not Found",
    };
  }

  return {
    title: `${data.tag.name} - Blog`,
    description: `Posts tagged with ${data.tag.name}`,
  };
}

export default async function TagPage(props: TagPageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const page = searchParams.page ? parseNumber(searchParams.page) : 1;

  const data = await getPostsByTag(params.slug, page, 12);

  if (!data.tag) {
    notFound();
  }

  const { posts, pagination } = data;

  return (
    <div className="flex min-h-screen flex-col">
      <BlogHeader />
      <main className="flex-1">
        <div className="container mx-auto max-w-7xl px-4 py-8 md:py-12">
          <div className="mb-8">
            <h1 className="font-bold text-4xl md:text-5xl">#{data.tag.name}</h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Posts tagged with {data.tag.name}
            </p>
          </div>

          {posts.length > 0 ? (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-4">
                  {pagination.page > 1 && (
                    <Link
                      href={{
                        pathname: `/blog/tag/${params.slug}`,
                        query: { page: pagination.page - 1 },
                      }}
                    >
                      <Button variant="outline">Previous</Button>
                    </Link>
                  )}
                  <span className="text-muted-foreground text-sm">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  {pagination.page < pagination.totalPages && (
                    <Link
                      href={{
                        pathname: `/blog/tag/${params.slug}`,
                        query: { page: pagination.page + 1 },
                      }}
                    >
                      <Button variant="outline">Next</Button>
                    </Link>
                  )}
                </div>
              )}
            </>
          ) : (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">
                No posts found with this tag.
              </p>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
