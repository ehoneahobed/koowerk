import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublicPosts } from "@/actions/blog/posts";
import { getCategories } from "@/actions/cms/categories";
import { getTags } from "@/actions/cms/tags";
import { AdCard } from "@/components/blog/ad-card";
import { BlogHeader } from "@/components/blog/blog-header";
import { BlogHero } from "@/components/blog/blog-hero";
import { BlogStats } from "@/components/blog/blog-stats";
import { CategoriesList } from "@/components/blog/categories-list";
import { InstagramPosts } from "@/components/blog/instagram-posts";
import { PostCard } from "@/components/blog/post-card";
import { SearchBar } from "@/components/blog/search-bar";
import { TagCloud } from "@/components/blog/tag-cloud";
import { TopAuthors } from "@/components/blog/top-authors";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/lib/config";
import { parseNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog",
  description: "Latest blog posts and articles",
  openGraph: {
    title: "Blog",
    description: "Latest blog posts and articles",
    url: `${siteConfig.url}/blog`,
  },
};

type BlogPageProps = {
  searchParams: Promise<{
    page?: string;
    category?: string;
    tag?: string;
    search?: string;
  }>;
};

export default async function BlogPage(props: BlogPageProps) {
  const searchParams = await props.searchParams;
  const page = searchParams.page ? parseNumber(searchParams.page) : 1;
  const category = searchParams.category as string | undefined;
  const tag = searchParams.tag as string | undefined;
  const search = searchParams.search as string | undefined;

  const [postsData, _categories, tags] = await Promise.all([
    getPublicPosts({
      page,
      limit: 12,
      search,
      categoryId: category,
      tagId: tag,
    }),
    getCategories(),
    getTags(),
  ]);

  const { posts, pagination } = postsData;

  // Get "Recently Posted" - 2 large featured posts
  const recentlyPosted = posts.slice(0, 2);
  const regularPosts = posts.slice(2);

  return (
    <div className="flex min-h-screen flex-col">
      <BlogHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <BlogHero />

        <div className="container mx-auto max-w-7xl px-4 py-8 md:py-12">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Main Content */}
            <div className="lg:col-span-8">
              {/* Recently Posted Section */}
              {recentlyPosted.length > 0 && (
                <div className="mb-12">
                  <h2 className="mb-6 font-bold text-2xl">Recently Posted</h2>
                  <div className="grid gap-6 md:grid-cols-2">
                    {recentlyPosted.map((post) => (
                      <PostCard featured key={post.id} post={post} />
                    ))}
                  </div>
                </div>
              )}

              {/* Regular Posts Grid */}
              {regularPosts.length > 0 && (
                <>
                  <div className="mb-8 grid gap-6 md:grid-cols-2">
                    {regularPosts.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </div>

                  {pagination.totalPages > 1 && (
                    <div className="mt-12 flex items-center justify-center gap-4">
                      {pagination.page > 1 && (
                        <Link
                          href={{
                            pathname: "/blog",
                            query: {
                              ...searchParams,
                              page: pagination.page - 1,
                            },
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
                            pathname: "/blog",
                            query: {
                              ...searchParams,
                              page: pagination.page + 1,
                            },
                          }}
                        >
                          <Button variant="outline">Next</Button>
                        </Link>
                      )}
                    </div>
                  )}
                </>
              )}
              {posts.length === 0 && (
                <Card className="p-12 text-center">
                  <p className="text-muted-foreground">
                    No posts found. Check back soon!
                  </p>
                </Card>
              )}
            </div>

            {/* Right Sidebar */}
            <aside className="space-y-6 lg:col-span-4">
              {/* Search */}
              <Card className="p-6">
                <h3 className="mb-4 font-semibold text-sm uppercase tracking-wide">
                  Search
                </h3>
                <SearchBar placeholder="Search posts..." />
                <div className="mt-6 border-t pt-6">
                  <TagCloud tags={tags} title="Tags" />
                </div>
              </Card>

              {/* Top Authors */}
              <Suspense fallback={<Card className="p-6">Loading...</Card>}>
                <TopAuthors />
              </Suspense>

              {/* Advertisement Card */}
              <AdCard />

              {/* Categories */}
              <Suspense fallback={<Card className="p-6">Loading...</Card>}>
                <CategoriesList />
              </Suspense>

              {/* Today's Update */}
              <Suspense fallback={<Card className="p-6">Loading...</Card>}>
                <BlogStats />
              </Suspense>

              {/* Instagram Posts */}
              <InstagramPosts />
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
