import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { CategoryForm } from "@/components/cms/category-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export const metadata: Metadata = {
  title: "New Category",
  description: "Create a new category",
};

export default async function NewCategoryPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms/categories/new" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">New Category</h1>
      <CategoryForm />
    </div>
  );
}
