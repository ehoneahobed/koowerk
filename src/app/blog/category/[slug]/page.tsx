import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostsByCategory } from "@/actions/blog/posts";
import { BlogHeader } from "@/components/blog/blog-header";
import { PostCard } from "@/components/blog/post-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { parseNumber } from "@/lib/utils";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata(
  props: CategoryPageProps
): Promise<Metadata> {
  const params = await props.params;
  const data = await getPostsByCategory(params.slug, 1, 1);

  if (!data.category) {
    return {
      title: "Category Not Found",
    };
  }

  return {
    title: `${data.category.name} - Blog`,
    description:
      data.category.description || `Posts in ${data.category.name} category`,
  };
}

export default async function CategoryPage(props: CategoryPageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const page = searchParams.page ? parseNumber(searchParams.page) : 1;

  const data = await getPostsByCategory(params.slug, page, 12);

  if (!data.category) {
    notFound();
  }

  const { posts, pagination } = data;

  return (
    <div className="flex min-h-screen flex-col">
      <BlogHeader />
      <main className="flex-1">
        <div className="container mx-auto max-w-7xl px-4 py-8 md:py-12">
          <div className="mb-8">
            <h1 className="font-bold text-4xl md:text-5xl">
              {data.category.name}
            </h1>
            {data.category.description && (
              <p className="mt-4 text-lg text-muted-foreground">
                {data.category.description}
              </p>
            )}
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
                        pathname: `/blog/category/${params.slug}`,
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
                        pathname: `/blog/category/${params.slug}`,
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
                No posts found in this category.
              </p>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
