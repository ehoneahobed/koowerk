import { siteConfig } from "@/lib/config";
import { prisma } from "@/lib/prisma";

// Regex pattern for removing trailing slashes
const TRAILING_SLASH_REGEX = /\/$/;

export type SitemapUrl = {
  url: string;
  lastModified: Date | string;
  changeFrequency?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: number;
};

/**
 * Generate sitemap URLs for all published posts and pages
 */
export async function generateSitemapUrls(): Promise<SitemapUrl[]> {
  const baseUrl = siteConfig.url.replace(TRAILING_SLASH_REGEX, "");
  const urls: SitemapUrl[] = [];

  // Add homepage
  urls.push({
    url: baseUrl,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 1.0,
  });

  // Add blog listing
  urls.push({
    url: `${baseUrl}/blog`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 0.9,
  });

  // Add all published posts
  const posts = await prisma.post.findMany({
    where: {
      status: "published",
    },
    select: {
      slug: true,
      updatedAt: true,
      publishedAt: true,
    },
    orderBy: {
      publishedAt: "desc",
    },
  });

  for (const post of posts) {
    urls.push({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Add all published pages
  const pages = await prisma.page.findMany({
    where: {
      status: "published",
    },
    select: {
      slug: true,
      updatedAt: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  for (const page of pages) {
    urls.push({
      url: `${baseUrl}/${page.slug}`,
      lastModified: page.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  // Add categories
  const categories = await prisma.category.findMany({
    select: {
      slug: true,
      updatedAt: true,
    },
  });

  for (const category of categories) {
    urls.push({
      url: `${baseUrl}/blog/category/${category.slug}`,
      lastModified: category.updatedAt,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  // Add tags
  const tags = await prisma.tag.findMany({
    select: {
      slug: true,
      updatedAt: true,
    },
  });

  for (const tag of tags) {
    urls.push({
      url: `${baseUrl}/blog/tag/${tag.slug}`,
      lastModified: tag.updatedAt,
      changeFrequency: "weekly",
      priority: 0.5,
    });
  }

  return urls;
}

/**
 * Generate sitemap.xml content
 */
export async function generateSitemapXml(): Promise<string> {
  const urls = await generateSitemapUrls();
  const _baseUrl = siteConfig.url.replace(TRAILING_SLASH_REGEX, "");

  const urlElements = urls
    .map((item) => {
      const lastMod =
        item.lastModified instanceof Date
          ? item.lastModified.toISOString()
          : new Date(item.lastModified).toISOString();

      return `  <url>
    <loc>${escapeXml(item.url)}</loc>
    <lastmod>${lastMod}</lastmod>
    ${item.changeFrequency ? `<changefreq>${item.changeFrequency}</changefreq>` : ""}
    ${item.priority !== undefined ? `<priority>${item.priority}</priority>` : ""}
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlElements}
</urlset>`;
}

/**
 * Escape XML special characters
 */
function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Export for use in route handler
export { escapeXml };
