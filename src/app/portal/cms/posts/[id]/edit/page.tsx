import type { Route } from "next";
import { notFound, redirect } from "next/navigation";
import { getPost } from "@/actions/cms/posts";
import { getSession } from "@/actions/get-session";
import { PostForm } from "@/components/cms/post-form";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export async function generateMetadata(
  props: PageProps<"/portal/cms/posts/[id]/edit">
) {
  const { id: postId } = await props.params;
  const post = await getPost(postId);

  if (!post) {
    return {
      title: "Post not found",
      description: "The post you are looking for does not exist",
    };
  }

  return {
    title: `Edit Post ${post.title}`,
    description: `Edit the post ${post.title}`,
  };
}

export default async function EditPostPage(
  props: PageProps<"/portal/cms/posts/[id]/edit">
) {
  const { id: postId } = await props.params;
  const session = await getSession();

  if (!session?.user) {
    redirect(
      redirectAfterLogin({
        callbackUrl: `/portal/cms/posts/${postId}/edit` as Route,
      })
    );
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const post = await getPost(postId);

  if (!post) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">Edit Post</h1>
      <PostForm
        initialData={{
          title: post.title,
          slug: post.slug,
          content: post.content,
          excerpt: post.excerpt,
          featuredImage: post.featuredImage,
          status: post.status,
          publishedAt: post.publishedAt,
          metaTitle: post.metaTitle,
          metaDescription: post.metaDescription,
          metaKeywords: post.metaKeywords,
          ogImage: post.ogImage,
          categoryIds: post.categories.map((pc) => pc.category.id),
          tagIds: post.tags.map((pt) => pt.tag.id),
        }}
        postId={post.id}
      />
    </div>
  );
}
