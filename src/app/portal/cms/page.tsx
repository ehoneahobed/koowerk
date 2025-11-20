import { FileText, Folder, Image, Plus, Tag } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCategories } from "@/actions/cms/categories";
import { getMediaList } from "@/actions/cms/media";
import { getPages } from "@/actions/cms/pages";
import { getPosts } from "@/actions/cms/posts";
import { getTags } from "@/actions/cms/tags";
import { getSession } from "@/actions/get-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export const metadata: Metadata = {
  title: "CMS Dashboard",
  description: "Manage your CMS content",
};

type Stat = {
  title: string;
  count: number;
  icon: React.ElementType;
  href: Route;
  color: string;
};

export default async function CMSDashboard() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const [postsData, pagesData, mediaData, categories, tags] = await Promise.all(
    [
      getPosts({ limit: 5 }),
      getPages({ limit: 5 }),
      getMediaList({ limit: 5 }),
      getCategories(),
      getTags(),
    ]
  );

  const stats: Stat[] = [
    {
      title: "Posts",
      count: postsData.pagination.total,
      icon: FileText,
      href: "/portal/cms/posts",
      color: "var(--theme-primary)",
    },
    {
      title: "Pages",
      count: pagesData.pagination.total,
      icon: FileText,
      href: "/portal/cms/pages",
      color: "var(--theme-accent)",
    },
    {
      title: "Media",
      count: mediaData.pagination.total,
      icon: Image,
      href: "/portal/cms/media",
      color: "var(--theme-secondary)",
    },
    {
      title: "Categories",
      count: categories.length,
      icon: Folder,
      href: "/portal/cms/categories",
      color: "var(--theme-secondary)",
    },
    {
      title: "Tags",
      count: tags.length,
      icon: Tag,
      href: "/portal/cms/tags",
      color: "text-pink-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl text-foreground">CMS Dashboard</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="font-medium text-muted-foreground text-sm">
                {stat.title}
              </CardTitle>
              <stat.icon
                className={
                  stat.color.startsWith("var(")
                    ? "h-4 w-4"
                    : `h-4 w-4 ${stat.color}`
                }
                style={
                  stat.color.startsWith("var(")
                    ? { color: stat.color }
                    : undefined
                }
              />
            </CardHeader>
            <CardContent>
              <div className="font-bold text-2xl">{stat.count}</div>
              <Link
                className="text-muted-foreground text-xs hover:underline"
                href={stat.href}
              >
                View all →
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Posts</CardTitle>
              <Link href="/portal/cms/posts/new">
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  New Post
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {postsData.posts.length === 0 ? (
              <p className="text-muted-foreground text-sm">No posts yet</p>
            ) : (
              <div className="space-y-2">
                {postsData.posts.map((post) => (
                  <Link
                    className="block rounded-lg border p-3 hover:bg-muted"
                    href={`/portal/cms/posts/${post.id}/edit`}
                    key={post.id}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{post.title}</p>
                        <p className="text-muted-foreground text-xs">
                          {post.status} •{" "}
                          {new Date(post.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Pages</CardTitle>
              <Link href="/portal/cms/pages/new">
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  New Page
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {pagesData.pages.length === 0 ? (
              <p className="text-muted-foreground text-sm">No pages yet</p>
            ) : (
              <div className="space-y-2">
                {pagesData.pages.map((page) => (
                  <Link
                    className="block rounded-lg border p-3 hover:bg-muted"
                    href={`/portal/cms/pages/${page.id}/edit`}
                    key={page.id}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{page.title}</p>
                        <p className="text-muted-foreground text-xs">
                          {page.status} •{" "}
                          {new Date(page.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
