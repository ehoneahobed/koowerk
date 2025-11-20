import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getComments } from "@/actions/blog/comments";
import { getPublicPost, getRelatedPosts } from "@/actions/blog/posts";
import { AuthorBio } from "@/components/blog/author-bio";
import { BlogHeader } from "@/components/blog/blog-header";
import { CommentForm } from "@/components/blog/comment-form";
import { CommentList } from "@/components/blog/comment-list";
import { NewsletterSignup } from "@/components/blog/newsletter-signup";
import { PostMeta } from "@/components/blog/post-meta";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { ReadingTime } from "@/components/blog/reading-time";
import { RelatedPosts } from "@/components/blog/related-posts";
import { SocialShare } from "@/components/blog/social-share";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/lib/config";

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(
  props: BlogPostPageProps
): Promise<Metadata> {
  const params = await props.params;
  const post = await getPublicPost(params.slug);

  if (!post) {
    return {
      title: "Post Not Found",
    };
  }

  const metaTitle = post.metaTitle || post.title;
  const metaDescription =
    post.metaDescription || post.excerpt || post.content.substring(0, 160);
  const ogImage = post.ogImage || post.featuredImage || siteConfig.og;

  return {
    title: metaTitle,
    description: metaDescription,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      images: [ogImage],
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      authors: [post.author.name],
      url: `${siteConfig.url}/blog/${post.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
      images: [ogImage],
    },
    keywords: post.metaKeywords?.split(",").map((k) => k.trim()),
  };
}

export default async function BlogPostPage(props: BlogPostPageProps) {
  const params = await props.params;
  const post = await getPublicPost(params.slug);

  if (!post) {
    notFound();
  }

  const [comments, relatedPosts] = await Promise.all([
    getComments(post.id),
    getRelatedPosts(post.id, 3),
  ]);

  const postUrl = `${siteConfig.url}/blog/${post.slug}`;

  return (
    <div className="flex min-h-screen flex-col">
      <BlogHeader />
      <ReadingProgress />
      <main className="flex-1">
        <div className="container mx-auto max-w-7xl px-4 py-8 md:py-12">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Main Content */}
            <article className="lg:col-span-8">
              {/* Header */}
              <header className="mb-8 space-y-6">
                {post.categories.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {post.categories.map(({ category }) => (
                      <Link
                        href={`/blog/category/${category.slug}`}
                        key={category.id}
                      >
                        <Badge
                          className="transition-colors hover:bg-primary hover:text-primary-foreground"
                          variant="secondary"
                        >
                          {category.name}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
                <h1 className="font-bold text-4xl leading-tight tracking-tight md:text-5xl lg:text-6xl">
                  {post.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <PostMeta
                    author={post.author}
                    publishedAt={post.publishedAt || post.createdAt}
                  />
                  <ReadingTime content={post.content} />
                </div>
                {post.excerpt && (
                  <p className="text-muted-foreground text-xl leading-relaxed">
                    {post.excerpt}
                  </p>
                )}
              </header>

              {/* Featured Image */}
              {post.featuredImage && (
                <div className="-mx-4 md:-mx-8 relative mb-8 h-64 w-full overflow-hidden rounded-lg md:h-[500px]">
                  <Image
                    alt={post.title}
                    className="object-cover"
                    fill
                    priority
                    src={post.featuredImage}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>
              )}

              {/* Content */}
              <div
                className="prose prose-lg dark:prose-invert max-w-none prose-img:rounded-lg prose-headings:font-bold prose-a:text-primary prose-h1:text-4xl prose-h2:text-3xl prose-h3:text-2xl prose-headings:tracking-tight prose-a:no-underline prose-img:shadow-lg hover:prose-a:underline"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: CMS content controlled by authenticated users
                dangerouslySetInnerHTML={{ __html: post.content }}
              />

              {/* Tags */}
              {post.tags.length > 0 && (
                <div className="mt-12 flex flex-wrap items-center gap-3 border-t pt-6">
                  <span className="font-medium text-muted-foreground text-sm">
                    Tags:
                  </span>
                  {post.tags.map(({ tag }) => (
                    <Link href={`/blog/tag/${tag.slug}`} key={tag.id}>
                      <Badge
                        className="transition-colors hover:bg-primary hover:text-primary-foreground"
                        variant="outline"
                      >
                        {tag.name}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}

              {/* Social Sharing */}
              <div className="mt-8">
                <SocialShare
                  description={post.excerpt || undefined}
                  title={post.title}
                  url={postUrl}
                />
              </div>

              {/* Author Bio */}
              <div className="mt-12">
                <AuthorBio author={post.author} />
              </div>

              {/* Newsletter Signup */}
              <div className="mt-12">
                <NewsletterSignup variant="inline" />
              </div>

              {/* Comments Section */}
              <div className="mt-12 space-y-8">
                <div className="border-t pt-8">
                  <CommentList comments={comments} />
                </div>
                <Card className="p-6">
                  <h3 className="mb-4 font-semibold text-lg">
                    Leave a comment
                  </h3>
                  <CommentForm postId={post.id} />
                </Card>
              </div>

              {/* Related Posts */}
              {relatedPosts.length > 0 && (
                <div className="mt-12 border-t pt-12">
                  <RelatedPosts posts={relatedPosts} />
                </div>
              )}
            </article>

            {/* Sidebar */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 space-y-6">
                <Card className="p-6">
                  <TableOfContents content={post.content} />
                </Card>
                <NewsletterSignup />
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
