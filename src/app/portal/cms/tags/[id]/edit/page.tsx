import type { Route } from "next";
import { notFound, redirect } from "next/navigation";
import { getTag } from "@/actions/cms/tags";
import { getSession } from "@/actions/get-session";
import { TagForm } from "@/components/cms/tag-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export async function generateMetadata(
  props: PageProps<"/portal/cms/tags/[id]/edit">
) {
  const { id: tagId } = await props.params;
  const tag = await getTag(tagId);

  if (!tag) {
    return {
      title: "Tag not found",
      description: "The tag you are looking for does not exist",
    };
  }

  return {
    title: `Edit Tag ${tag.name}`,
    description: `Edit the tag ${tag.name}`,
  };
}

export default async function EditTagPage(
  props: PageProps<"/portal/cms/tags/[id]/edit">
) {
  const { id: tagId } = await props.params;
  const session = await getSession();

  if (!session?.user) {
    redirect(
      redirectAfterLogin({
        callbackUrl: `/portal/cms/tags/${tagId}/edit` as Route,
      })
    );
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const tag = await getTag(tagId);

  if (!tag) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">Edit Tag</h1>
      <TagForm
        initialData={{
          name: tag.name,
          slug: tag.slug,
        }}
        tagId={tag.id}
      />
    </div>
  );
}
