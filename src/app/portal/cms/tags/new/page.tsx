import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { TagForm } from "@/components/cms/tag-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export const metadata: Metadata = {
  title: "New Tag",
  description: "Create a new tag",
};

export default async function NewTagPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms/tags/new" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">New Tag</h1>
      <TagForm />
    </div>
  );
}
