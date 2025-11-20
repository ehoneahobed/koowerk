import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getPublicPage } from "@/actions/blog/posts";
import { BlogHeader } from "@/components/blog/blog-header";
import { PostMeta } from "@/components/blog/post-meta";
import { siteConfig } from "@/lib/config";

type DynamicPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(
  props: DynamicPageProps
): Promise<Metadata> {
  const params = await props.params;
  const page = await getPublicPage(params.slug);

  if (!page) {
    return {
      title: "Page Not Found",
    };
  }

  const metaTitle = page.metaTitle || page.title;
  const metaDescription =
    page.metaDescription || page.excerpt || page.content.substring(0, 160);
  const ogImage = page.ogImage || page.featuredImage || siteConfig.og;

  return {
    title: metaTitle,
    description: metaDescription,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      images: [ogImage],
      url: `${siteConfig.url}/${page.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
      images: [ogImage],
    },
    keywords: page.metaKeywords?.split(",").map((k) => k.trim()),
  };
}

export default async function DynamicPage(props: DynamicPageProps) {
  const params = await props.params;
  const page = await getPublicPage(params.slug);

  if (!page) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <BlogHeader />
      <main className="flex-1">
        <div className="container mx-auto max-w-4xl px-4 py-8 md:py-12">
          <article className="space-y-8">
            {/* Header */}
            <header className="space-y-4">
              <h1 className="font-bold text-4xl md:text-5xl">{page.title}</h1>
              <PostMeta
                author={page.author}
                publishedAt={page.publishedAt || page.createdAt}
              />
              {page.excerpt && (
                <p className="text-muted-foreground text-xl">{page.excerpt}</p>
              )}
            </header>

            {/* Featured Image */}
            {page.featuredImage && (
              <div className="-mx-4 md:-mx-8 relative h-64 w-full md:h-96">
                <Image
                  alt={page.title}
                  className="object-cover"
                  fill
                  priority
                  src={page.featuredImage}
                />
              </div>
            )}

            {/* Content */}
            <div
              className="prose prose-lg dark:prose-invert max-w-none"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: CMS content controlled by authenticated users
              dangerouslySetInnerHTML={{ __html: page.content }}
            />
          </article>
        </div>
      </main>
    </div>
  );
}
