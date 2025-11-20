import type { Route } from "next";
import { notFound, redirect } from "next/navigation";
import { getCategory } from "@/actions/cms/categories";
import { getSession } from "@/actions/get-session";
import { CategoryForm } from "@/components/cms/category-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export async function generateMetadata(
  props: PageProps<"/portal/cms/categories/[id]/edit">
) {
  const { id: categoryId } = await props.params;
  const category = await getCategory(categoryId);

  if (!category) {
    return {
      title: "Category not found",
      description: "The category you are looking for does not exist",
    };
  }

  return {
    title: `Edit Category ${category.name}`,
    description: `Edit the category ${category.name}`,
  };
}

export default async function EditCategoryPage(
  props: PageProps<"/portal/cms/categories/[id]/edit">
) {
  const { id: categoryId } = await props.params;
  const session = await getSession();

  if (!session?.user) {
    redirect(
      redirectAfterLogin({
        callbackUrl: `/portal/cms/categories/${categoryId}/edit` as Route,
      })
    );
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const category = await getCategory(categoryId);

  if (!category) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">Edit Category</h1>
      <CategoryForm
        categoryId={category.id}
        initialData={{
          name: category.name,
          slug: category.slug,
          description: category.description,
          parentId: category.parentId,
        }}
      />
    </div>
  );
}
