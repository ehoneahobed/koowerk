import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getPages } from "@/actions/cms/pages";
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
import { PagesTableActions } from "./_components/pages-table-actions";

export default async function PagesPage(props: PageProps<"/portal/cms/pages">) {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms/pages" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const { page: pageNumber, status, search } = await props.searchParams;

  const page = pageNumber ? parseNumber(pageNumber as string) : 1;
  const { pages, pagination } = await getPages({
    page,
    limit: 10,
    status: status as "draft" | "published" | undefined,
    search: search as string | undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl text-foreground">Pages</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Static content pages accessible at{" "}
            <code className="rounded bg-muted px-1">/[slug]</code>. Use for
            About, Contact, Terms, Privacy Policy, etc.
          </p>
        </div>
        <Link href="/portal/cms/pages/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Page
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
            {pages.length === 0 ? (
              <TableRow>
                <TableCell
                  className="text-center text-muted-foreground"
                  colSpan={5}
                >
                  No pages found
                </TableCell>
              </TableRow>
            ) : (
              pages.map(
                ({ title, status: pageStatus, author, createdAt, id }) => (
                  <TableRow key={id}>
                    <TableCell className="font-medium">{title}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          status === "published"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {pageStatus}
                      </span>
                    </TableCell>
                    <TableCell>{author.name || author.email}</TableCell>
                    <TableCell>
                      {new Date(createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <PagesTableActions
                        page={{ id, title, status: pageStatus }}
                      />
                    </TableCell>
                  </TableRow>
                )
              )
            )}
          </TableBody>
        </Table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground text-sm">
            Showing {pagination.page * pagination.limit - pagination.limit + 1}{" "}
            to {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
            of {pagination.total} pages
          </p>
          <div className="flex gap-2">
            {pagination.page > 1 && (
              <Link href={`/portal/cms/pages?page=${pagination.page - 1}`}>
                <Button variant="outline">Previous</Button>
              </Link>
            )}
            {pagination.page < pagination.totalPages && (
              <Link href={`/portal/cms/pages?page=${pagination.page + 1}`}>
                <Button variant="outline">Next</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
