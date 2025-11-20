import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { PostForm } from "@/components/cms/post-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export const metadata: Metadata = {
  title: "New Post",
  description: "Create a new post",
};

export default async function NewPostPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms/posts/new" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">New Post</h1>
      <PostForm />
    </div>
  );
}
