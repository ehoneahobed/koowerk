import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getPosts } from "@/actions/cms/posts";
import { getSession } from "@/actions/get-session";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { isAdmin } from "@/lib/rbac";
import { parseNumber, redirectAfterLogin } from "@/lib/utils";
import { PostsTableActions } from "./_components/posts-table-actions";

export default async function PostsPage(props: PageProps<"/portal/cms/posts">) {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms/posts" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const { page: pageNumber, status, search } = await props.searchParams;
  const page = pageNumber ? parseNumber(pageNumber as string) : 1;
  const { posts, pagination } = await getPosts({
    page,
    limit: 10,
    status: status as "draft" | "published" | undefined,
    search: search as string | undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl text-foreground">Posts</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Blog articles accessible at{" "}
            <code className="rounded bg-muted px-1">/blog/[slug]</code>. Posts
            can be organized with categories and tags, and appear in blog
            listings and feeds.
          </p>
        </div>
        <Link href="/portal/cms/posts/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Post
          </Button>
        </Link>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.length === 0 ? (
              <TableRow>
                <TableCell
                  className="text-center text-muted-foreground"
                  colSpan={5}
                >
                  No posts found
                </TableCell>
              </TableRow>
            ) : (
              posts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="font-medium">{post.title}</TableCell>
                  <TableCell>
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
                        post.status === "published"
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {post.status}
                    </span>
                  </TableCell>
                  <TableCell>{post.author.name || post.author.email}</TableCell>
                  <TableCell>
                    {new Date(post.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <PostsTableActions post={post} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground text-sm">
            Showing {pagination.page * pagination.limit - pagination.limit + 1}{" "}
            to {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
            of {pagination.total} posts
          </p>
          <div className="flex gap-2">
            {pagination.page > 1 && (
              <Link
                href={{
                  pathname: "/portal/cms/posts",
                  query: { page: pagination.page - 1 },
                }}
              >
                <Button variant="outline">Previous</Button>
              </Link>
            )}
            {pagination.page < pagination.totalPages && (
              <Link
                href={{
                  pathname: "/portal/cms/posts",
                  query: { page: pagination.page + 1 },
                }}
              >
                <Button variant="outline">Next</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
