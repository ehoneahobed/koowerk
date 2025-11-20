import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { searchPosts } from "@/actions/blog/posts";
import { BlogHeader } from "@/components/blog/blog-header";
import { PostCard } from "@/components/blog/post-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { parseNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Search - Blog",
  description: "Search blog posts",
};

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
    page?: string;
  }>;
};

function SearchResults({ query, page }: { query: string; page: number }) {
  return (
    <Suspense fallback={<div>Searching...</div>}>
      <SearchResultsContent page={page} query={query} />
    </Suspense>
  );
}

async function SearchResultsContent({
  query,
  page,
}: {
  query: string;
  page: number;
}) {
  const data = await searchPosts(query, page, 12);
  const { posts, pagination } = data;

  if (posts.length === 0) {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">No posts found for "{query}".</p>
      </Card>
    );
  }

  return (
    <>
      <div className="mb-4">
        <p className="text-muted-foreground">
          Found {pagination.total} result{pagination.total !== 1 ? "s" : ""} for
          "{query}"
        </p>
      </div>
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
                pathname: "/blog/search",
                query: { q: query, page: pagination.page - 1 },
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
                pathname: "/blog/search",
                query: { q: query, page: pagination.page + 1 },
              }}
            >
              <Button variant="outline">Next</Button>
            </Link>
          )}
        </div>
      )}
    </>
  );
}

export default async function SearchPage(props: SearchPageProps) {
  const searchParams = await props.searchParams;
  const query = (searchParams.q as string) || "";
  const page = searchParams.page ? parseNumber(searchParams.page) : 1;

  return (
    <div className="flex min-h-screen flex-col">
      <BlogHeader />
      <main className="flex-1">
        <div className="container mx-auto max-w-7xl px-4 py-8 md:py-12">
          <div className="mb-8">
            <h1 className="font-bold text-4xl md:text-5xl">Search</h1>
            {query && (
              <p className="mt-4 text-lg text-muted-foreground">
                Results for: <strong>{query}</strong>
              </p>
            )}
          </div>

          {query ? (
            <SearchResults page={page} query={query} />
          ) : (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">
                Enter a search query to find posts.
              </p>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
