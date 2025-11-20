import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { PageForm } from "@/components/cms/page-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export const metadata: Metadata = {
  title: "New Page",
  description: "Create a new page",
};

export default async function NewPagePage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms/pages/new" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">New Page</h1>
      <PageForm />
    </div>
  );
}
