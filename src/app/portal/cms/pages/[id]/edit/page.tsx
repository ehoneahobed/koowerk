import type { Route } from "next";
import { notFound, redirect } from "next/navigation";
import { getPage } from "@/actions/cms/pages";
import { getSession } from "@/actions/get-session";
import { PageForm } from "@/components/cms/page-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export async function generateMetadata(
  props: PageProps<"/portal/cms/pages/[id]/edit">
) {
  const { id: pageId } = await props.params;
  const page = await getPage(pageId);

  if (!page) {
    return {
      title: "Page not found",
      description: "The page you are looking for does not exist",
    };
  }

  return {
    title: `Edit Page ${page.title}`,
    description: `Edit the page ${page.title}`,
  };
}

export default async function EditPagePage(
  props: PageProps<"/portal/cms/pages/[id]/edit">
) {
  const { id: pageId } = await props.params;
  const session = await getSession();

  if (!session?.user) {
    redirect(
      redirectAfterLogin({
        callbackUrl: `/portal/cms/pages/${pageId}/edit` as Route,
      })
    );
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const page = await getPage(pageId);

  if (!page) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">Edit Page</h1>
      <PageForm
        initialData={{
          title: page.title,
          slug: page.slug,
          content: page.content,
          excerpt: page.excerpt,
          featuredImage: page.featuredImage,
          status: page.status,
          publishedAt: page.publishedAt,
          metaTitle: page.metaTitle,
          metaDescription: page.metaDescription,
          metaKeywords: page.metaKeywords,
          ogImage: page.ogImage,
        }}
        pageId={page.id}
      />
    </div>
  );
}
